import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import path from "path";
import fs from "fs";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, requireAdminRoleSession } from "./replitAuth";
import { authenticateApiKey, rateLimitApiKey, ApiAuthenticatedRequest } from "./middleware/apiAuth";
import { paymentService } from "./services/paymentService";
import { gatewayService } from "./services/gatewayService";
import { commissionService } from "./services/commissionService";
import { GatewayMapper } from "./utils/gatewayMapping";
import crypto from "crypto";
import bcrypt from "bcrypt";
import { z } from "zod";

// Validation schemas
const createPaymentSchema = z.object({
  amount: z.number().positive(),
  currency: z.string().optional(),
  orderId: z.string().optional(),
  customerInfo: z.object({
    email: z.string().email().optional(),
    phone: z.string().optional(),
    name: z.string().optional(),
  }).optional(),
  returnUrl: z.string().url().optional(),
  notifyUrl: z.string().url().optional(),
  metadata: z.any().optional(),
  gatewayType: z.string().optional(),
});

const createApiKeySchema = z.object({
  name: z.string().min(1),
  environment: z.enum(['production', 'sandbox']),
});

const createWithdrawalSchema = z.object({
  amount: z.number().positive(),
  settlementDetailId: z.string().optional(), // If not provided, uses default
});

const createSettlementDetailSchema = z.object({
  type: z.enum(['bank', 'upi']),
  accountName: z.string().min(1),
  accountNumber: z.string().optional(),
  ifscCode: z.string().optional(),
  bankName: z.string().optional(),
  upiId: z.string().optional(),
}).refine((data) => {
  if (data.type === 'bank') {
    return data.accountNumber && data.ifscCode && data.bankName;
  } else if (data.type === 'upi') {
    return data.upiId;
  }
  return false;
}, {
  message: "Bank accounts require accountNumber, ifscCode, and bankName. UPI accounts require upiId.",
});

const createGatewaySchema = z.object({
  name: z.string().min(1),
  type: z.enum(['gateway-a', 'gateway-b', 'gateway-c', 'payu', 'cashfree', 'axis']), // Support both generic and legacy types
  companyName: z.string().min(1),
  apiUrl: z.string().url(),
  credentials: z.object({
    clientId: z.string(),
    clientSecret: z.string(),
    merchantId: z.string().optional(),
    apiKey: z.string().optional(),
    secretKey: z.string().optional(),
  }),
  isTestMode: z.boolean().optional(),
});

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

const mobileLoginSchema = z.object({
  mobile: z.string().min(10).max(10),
  password: z.string().min(1),
});

const signupSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  mobile: z.string().min(10).max(10),
  password: z.string().min(6),
});

const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const profileSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  username: z.string().min(3, "Username must be at least 3 characters").optional(),
});

// Validation patterns for Indian compliance
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z][Z][0-9A-Z]$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;
const PINCODE_REGEX = /^[0-9]{6}$/;
const AADHAAR_REGEX = /^[0-9]{12}$/;

// KYC validation schemas with Indian compliance
const createKycSchema = z.object({
  businessType: z.enum(['individual', 'sole_prop', 'pvt_ltd', 'llp']),
  businessName: z.string().optional(),
  legalName: z.string().min(1, "Legal name is required"),
  pan: z.string().regex(PAN_REGEX, "Invalid PAN format (e.g., ABCDE1234F)"),
  gstin: z.string().regex(GSTIN_REGEX, "Invalid GSTIN format").optional(),
  udyamNo: z.string().optional(),
  cin: z.string().optional(),
  aadhaar: z.string().regex(AADHAAR_REGEX, "Invalid Aadhaar number").optional(),
  website: z.string().url().optional(),
  businessCategory: z.string().min(1, "Business category/MCC is required"),
  businessDescription: z.string().optional(),
  
  // Business metrics for gateway compliance
  expectedMonthlyVolume: z.number().positive("Expected monthly volume is required"),
  averageTicketSize: z.number().positive("Average ticket size is required"),
  refundPolicy: z.string().url("Valid refund policy URL is required"),
  privacyPolicy: z.string().url("Valid privacy policy URL is required"),
  termsConditions: z.string().url("Valid terms & conditions URL is required"),
  
  address: z.object({
    line1: z.string().min(1, "Address line 1 is required"),
    line2: z.string().optional(),
    city: z.string().min(1, "City is required"),
    state: z.string().min(1, "State is required"),
    pincode: z.string().regex(PINCODE_REGEX, "Invalid pincode format"),
    country: z.string().default('India'),
  }),
  contactEmail: z.string().email("Valid email is required"),
  contactPhone: z.string().regex(/^[0-9]{10}$/, "Phone number must be 10 digits"),
  signatory: z.object({
    name: z.string().min(1, "Signatory name is required"),
    dob: z.string().min(1, "Date of birth is required"),
    pan: z.string().regex(PAN_REGEX, "Invalid PAN format"),
    aadhaar: z.string().regex(AADHAAR_REGEX, "Invalid Aadhaar number").optional(),
    designation: z.string().min(1, "Designation is required"),
  }),
  bankDetails: z.object({
    accountHolder: z.string().min(1, "Account holder name is required"),
    accountNumber: z.string().min(9).max(18, "Invalid account number length"),
    ifsc: z.string().regex(IFSC_REGEX, "Invalid IFSC code format"),
    bankName: z.string().min(1, "Bank name is required"),
    accountType: z.enum(['savings', 'current']),
  }),
  documents: z.object({
    pan: z.string().min(1, "PAN document is required"),
    aadhaar: z.string().optional(),
    gst: z.string().optional(),
    addressProof: z.string().min(1, "Address proof is required"),
    bankProof: z.string().min(1, "Bank proof is required"),
    incorporation: z.string().optional(),
    websiteScreenshots: z.string().optional(),
  }),
}).refine((data) => {
  // Business name is required for non-individual businesses
  if (data.businessType !== 'individual' && !data.businessName) {
    return false;
  }
  // GSTIN is required for GST registered businesses
  if (data.businessType === 'pvt_ltd' || data.businessType === 'llp') {
    return data.gstin && data.gstin.length > 0;
  }
  // Aadhaar is required for individuals and sole proprietors
  if (data.businessType === 'individual' || data.businessType === 'sole_prop') {
    return data.aadhaar && data.aadhaar.length > 0;
  }
  return true;
}, {
  message: "Please provide required documents based on business type",
  path: ["businessType"],
});

const reviewKycSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  rejectionReason: z.string().optional(),
  allowedGatewayTypes: z.array(z.string()).optional(),
});

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Initialize default gateways
  await initializeDefaultGateways();

  // Initialize demo users
  await initializeDemoUsers();

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Update user profile
  app.patch('/api/user/profile', isAuthenticated, async (req: any, res) => {
    try {
      const validatedData = profileSchema.parse(req.body);
      const userId = req.user.claims.sub;

      const updatedUser = await storage.upsertUser({ id: userId, ...validatedData });
      res.json(updatedUser);
    } catch (error) {
      console.error('Profile update error:', error);
      res.status(400).json({
        message: error instanceof Error ? error.message : 'Failed to update profile'
      });
    }
  });

  // Profile image upload configuration
  const profileUploadDir = path.join(process.cwd(), 'uploads', 'profiles');
  
  // Ensure profile upload directory exists
  if (!fs.existsSync(profileUploadDir)) {
    fs.mkdirSync(profileUploadDir, { recursive: true });
  }

  // Configure multer for profile images
  const profileUploadStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, profileUploadDir);
    },
    filename: (req: any, file, cb) => {
      // Create secure filename with user ID, timestamp, and original extension
      const userId = req.user?.claims?.sub || 'anonymous';
      const timestamp = Date.now();
      const randomString = crypto.randomBytes(8).toString('hex');
      const extension = path.extname(file.originalname).toLowerCase();
      const filename = `profile_${userId}_${timestamp}_${randomString}${extension}`;
      cb(null, filename);
    }
  });

  // File filter for profile images (stricter than KYC documents)
  const profileFileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Only allow image files for profile pictures
    const allowedTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/webp'
    ];
    
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp'];
    const extension = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(file.mimetype) && allowedExtensions.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed for profile pictures.'));
    }
  };

  const profileUpload = multer({ 
    storage: profileUploadStorage,
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit for profile images
      files: 1, // Single file upload
    },
    fileFilter: profileFileFilter
  });

  // Profile image upload endpoint
  app.post('/api/user/profile/image', isAuthenticated, profileUpload.single('profileImage'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No image file uploaded' });
      }

      const userId = req.user.claims.sub;
      const imageUrl = `/api/user/profile/images/${req.file.filename}`;

      // Update user's profile image URL in database
      const updatedUser = await storage.upsertUser({ 
        id: userId, 
        profileImageUrl: imageUrl 
      });

      res.json({
        message: 'Profile image uploaded successfully',
        user: updatedUser,
        imageUrl: imageUrl
      });

    } catch (error) {
      // Clean up file if there was an error
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      console.error('Profile image upload error:', error);
      res.status(400).json({
        message: error instanceof Error ? error.message : 'Failed to upload profile image'
      });
    }
  });

  // Serve profile images
  app.get('/api/user/profile/images/:filename', isAuthenticated, async (req: any, res) => {
    try {
      const { filename } = req.params;
      const userId = req.user.claims.sub;
      
      // Security check: only allow users to download their own profile images or admins
      const isAdmin = req.user.claims.role === 'admin';
      const isOwnFile = filename.includes(`profile_${userId}_`);
      
      if (!isAdmin && !isOwnFile) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const filePath = path.join(profileUploadDir, filename);
      
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: 'Image not found' });
      }

      // Set appropriate headers for image serving
      const extension = path.extname(filename).toLowerCase();
      let mimeType = 'image/jpeg'; // Default
      
      switch (extension) {
        case '.png':
          mimeType = 'image/png';
          break;
        case '.webp':
          mimeType = 'image/webp';
          break;
        case '.jpg':
        case '.jpeg':
          mimeType = 'image/jpeg';
          break;
      }

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
      res.sendFile(filePath);

    } catch (error) {
      console.error('Profile image serve error:', error);
      res.status(500).json({ message: 'Error serving profile image' });
    }
  });

  // Username/Password/Mobile login route for demo users  
  app.post('/api/auth/login', async (req, res) => {
    try {
      // Check if input is mobile number or username
      const isMobileLogin = req.body.mobile && !req.body.username;
      
      let user;
      if (isMobileLogin) {
        const validatedData = mobileLoginSchema.parse(req.body);
        const { mobile, password } = validatedData;
        user = await storage.getUserByMobile(mobile);
        
        if (!user || !user.passwordHash) {
          return res.status(401).json({ message: "Invalid mobile number or password" });
        }
        
        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) {
          return res.status(401).json({ message: "Invalid mobile number or password" });
        }
      } else {
        const validatedData = loginSchema.parse(req.body);
        const { username, password } = validatedData;
        user = await storage.getUserByUsername(username);
        
        if (!user || !user.passwordHash) {
          return res.status(401).json({ message: "Invalid username or password" });
        }
        
        // Verify password
        const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
        if (!isPasswordValid) {
          return res.status(401).json({ message: "Invalid username or password" });
        }
      }

      // Check if user is active
      if (user.status !== 'active') {
        return res.status(401).json({ message: "Account is not active" });
      }

      // Create session similar to OAuth flow
      const oneWeekFromNow = Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60); // 1 week in seconds
      (req as any).user = {
        claims: {
          sub: user.id,
          email: user.email,
          first_name: user.firstName,
          last_name: user.lastName,
          role: user.role,
          exp: oneWeekFromNow, // Set expiration time
        },
        expires_at: oneWeekFromNow, // Required by isAuthenticated middleware
        // Demo login doesn't need refresh tokens since password can be re-entered
      };

      // Log in the user
      req.login((req as any).user, (err) => {
        if (err) {
          console.error('Login error:', err);
          return res.status(500).json({ message: "Failed to log in" });
        }
        
        res.json({
          message: "Login successful",
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            status: user.status,
          },
        });
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Login failed' 
      });
    }
  });

  // Signup route
  app.post('/api/auth/signup', async (req, res) => {
    try {
      const validatedData = signupSchema.parse(req.body);
      const { firstName, lastName, email, mobile, password } = validatedData;

      // Check if user already exists with this email or mobile
      const existingUserByEmail = await storage.getUserByEmail(email);
      if (existingUserByEmail) {
        return res.status(409).json({ message: "User with this email already exists" });
      }

      const existingUserByMobile = await storage.getUserByMobile(mobile);
      if (existingUserByMobile) {
        return res.status(409).json({ message: "User with this mobile number already exists" });
      }

      // Hash password
      const saltRounds = 10;
      const passwordHash = await bcrypt.hash(password, saltRounds);

      // Create user
      const user = await storage.createUserWithPassword({
        username: mobile, // Use mobile as username for uniqueness
        email,
        mobile,
        passwordHash,
        firstName,
        lastName,
        role: 'user',
      });

      res.status(201).json({
        message: "Account created successfully",
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          mobile: user.mobile,
          firstName: user.firstName,
          lastName: user.lastName,
          role: user.role,
          status: user.status,
        },
      });
    } catch (error) {
      console.error('Signup error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Signup failed' 
      });
    }
  });

  // Forgot password route
  app.post('/api/auth/forgot-password', async (req, res) => {
    try {
      const validatedData = forgotPasswordSchema.parse(req.body);
      const { email } = validatedData;

      // Check if user exists
      const user = await storage.getUserByEmail(email);
      if (!user) {
        // Don't reveal if email exists for security
        return res.json({ message: "If an account with this email exists, a reset link has been sent" });
      }

      // In a real application, you would:
      // 1. Generate a secure reset token
      // 2. Store it in database with expiration
      // 3. Send email with reset link
      // For demo purposes, we'll just return success

      // TODO: Implement actual password reset email functionality
      console.log(`Password reset requested for user: ${user.email}`);
      
      res.json({ message: "If an account with this email exists, a reset link has been sent" });
    } catch (error) {
      console.error('Forgot password error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to process request' 
      });
    }
  });

  // Public API routes (require API key authentication)
  app.post('/api/v1/payments', authenticateApiKey, rateLimitApiKey(100), async (req: ApiAuthenticatedRequest, res) => {
    try {
      const validatedData = createPaymentSchema.parse(req.body);
      const result = await paymentService.createPayment(
        req.apiAuth!.userId, 
        validatedData, 
        req.apiAuth!.apiKey.id // Pass API key ID for gateway assignment
      );
      
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('Payment creation error:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Payment creation failed',
      });
    }
  });

  app.get('/api/v1/payments/:transactionId', authenticateApiKey, rateLimitApiKey(200), async (req: ApiAuthenticatedRequest, res) => {
    try {
      const transaction = await paymentService.getTransactionStatus(req.params.transactionId);
      
      if (!transaction || transaction.userId !== req.apiAuth!.userId) {
        return res.status(404).json({
          success: false,
          error: 'Transaction not found',
        });
      }

      res.json({
        success: true,
        data: {
          transactionId: transaction.id,
          status: transaction.status,
          amount: transaction.amount,
          currency: transaction.currency,
          createdAt: transaction.createdAt,
          updatedAt: transaction.updatedAt,
        },
      });
    } catch (error) {
      console.error('Transaction status error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch transaction status',
      });
    }
  });

  app.post('/api/v1/refunds', authenticateApiKey, rateLimitApiKey(50), async (req: ApiAuthenticatedRequest, res) => {
    try {
      const { transactionId, amount } = req.body;
      
      if (!transactionId) {
        return res.status(400).json({
          success: false,
          error: 'Transaction ID is required',
        });
      }

      const result = await paymentService.refundPayment(transactionId, amount);
      
      res.json({
        success: true,
        data: result,
      });
    } catch (error) {
      console.error('Refund error:', error);
      res.status(400).json({
        success: false,
        error: error instanceof Error ? error.message : 'Refund failed',
      });
    }
  });

  // Dashboard API routes (require user authentication)
  app.get('/api/dashboard/stats', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const stats = await storage.getUserStats(userId);
      const user = await storage.getUser(userId);
      
      res.json({
        walletBalance: user?.walletBalance || '0',
        ...stats,
      });
    } catch (error) {
      console.error('Dashboard stats error:', error);
      res.status(500).json({ message: 'Failed to fetch dashboard stats' });
    }
  });

  app.get('/api/transactions', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const limit = parseInt(req.query.limit as string) || 50;
      const transactions = await storage.getUserTransactions(userId, limit);
      
      res.json(transactions);
    } catch (error) {
      console.error('Transactions fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch transactions' });
    }
  });

  // API Key management
  app.get('/api/api-keys', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const apiKeys = await storage.getUserApiKeys(userId);
      
      res.json(apiKeys);
    } catch (error) {
      console.error('API keys fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch API keys' });
    }
  });

  app.post('/api/api-keys', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = createApiKeySchema.parse(req.body);
      
      // Generate API key
      const keyPrefix = validatedData.environment === 'production' ? 'sk_live_' : 'sk_test_';
      const keySecret = crypto.randomBytes(24).toString('hex');
      const apiKey = keyPrefix + keySecret;
      const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
      
      const createdApiKey = await storage.createApiKey({
        userId,
        name: validatedData.name,
        environment: validatedData.environment,
        keyHash,
        keyPrefix: apiKey.substring(0, 12) + '...',
      });

      res.json({
        ...createdApiKey,
        key: apiKey, // Only returned once during creation
      });
    } catch (error) {
      console.error('API key creation error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to create API key' 
      });
    }
  });

  app.delete('/api/api-keys/:id', isAuthenticated, async (req: any, res) => {
    try {
      await storage.revokeApiKey(req.params.id);
      res.json({ message: 'API key revoked successfully' });
    } catch (error) {
      console.error('API key revocation error:', error);
      res.status(500).json({ message: 'Failed to revoke API key' });
    }
  });

  // Withdrawal management
  app.get('/api/withdrawals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const withdrawals = await storage.getUserWithdrawals(userId);
      
      res.json(withdrawals);
    } catch (error) {
      console.error('Withdrawals fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch withdrawals' });
    }
  });

  app.post('/api/withdrawals', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = createWithdrawalSchema.parse(req.body);
      
      // Check user balance
      const user = await storage.getUser(userId);
      if (!user || parseFloat(user.walletBalance || '0') < validatedData.amount) {
        return res.status(400).json({ message: 'Insufficient wallet balance' });
      }

      // Get settlement detail - either specified ID or default
      let settlementDetail;
      if (validatedData.settlementDetailId) {
        // Get specific settlement detail
        const userSettlements = await storage.getUserSettlementDetails(userId);
        settlementDetail = userSettlements.find(s => s.id === validatedData.settlementDetailId && s.status === 'approved');
        
        if (!settlementDetail) {
          return res.status(400).json({ message: 'Invalid or unapproved settlement detail' });
        }
      } else {
        // Get default approved settlement detail
        const approvedSettlements = await storage.getApprovedSettlementDetails(userId);
        settlementDetail = approvedSettlements.find(s => s.isDefault);
        
        if (!settlementDetail) {
          return res.status(400).json({ 
            message: 'No approved settlement details found. Please add and get approval for bank/UPI details first.' 
          });
        }
      }

      // Convert settlement detail to bank details format
      const bankDetails = settlementDetail.type === 'bank' 
        ? {
            accountNumber: settlementDetail.accountNumber!,
            ifscCode: settlementDetail.ifscCode!,
            accountHolderName: settlementDetail.accountName,
            bankName: settlementDetail.bankName!,
          }
        : {
            upiId: settlementDetail.upiId!,
            accountHolderName: settlementDetail.accountName,
          };

      const withdrawal = await storage.createWithdrawal({
        userId,
        amount: validatedData.amount.toString(),
        bankDetails,
      });

      res.json(withdrawal);
    } catch (error) {
      console.error('Withdrawal creation error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to create withdrawal request' 
      });
    }
  });

  // Settlement Details management
  app.get('/api/settlement-details', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const settlementDetails = await storage.getUserSettlementDetails(userId);
      
      // Mask sensitive data for security
      const maskedDetails = settlementDetails.map(detail => ({
        ...detail,
        accountNumber: detail.accountNumber ? `****${detail.accountNumber.slice(-4)}` : undefined,
        upiId: detail.upiId && detail.upiId.includes('@') 
          ? `${detail.upiId.split('@')[0].slice(0, 3)}***@${detail.upiId.split('@')[1]}`
          : detail.upiId ? `${detail.upiId.slice(0, 3)}***` : undefined,
      }));
      
      res.json(maskedDetails);
    } catch (error) {
      console.error('Settlement details fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch settlement details' });
    }
  });

  app.post('/api/settlement-details', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = createSettlementDetailSchema.parse(req.body);
      
      const settlementDetail = await storage.createSettlementDetail({
        userId,
        ...validatedData,
      });

      res.json(settlementDetail);
    } catch (error) {
      console.error('Settlement detail creation error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to create settlement detail' 
      });
    }
  });

  app.get('/api/settlement-details/approved', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const approvedDetails = await storage.getApprovedSettlementDetails(userId);
      
      // Mask sensitive data for security
      const maskedDetails = approvedDetails.map(detail => ({
        ...detail,
        accountNumber: detail.accountNumber ? `****${detail.accountNumber.slice(-4)}` : undefined,
        upiId: detail.upiId ? `${detail.upiId.split('@')[0].slice(0, 3)}***@${detail.upiId.split('@')[1]}` : undefined,
      }));
      
      res.json(maskedDetails);
    } catch (error) {
      console.error('Approved settlement details fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch approved settlement details' });
    }
  });

  app.get('/api/settlement-details/default', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const approvedDetails = await storage.getApprovedSettlementDetails(userId);
      const defaultDetail = approvedDetails.find(d => d.isDefault);
      
      if (!defaultDetail) {
        return res.status(404).json({ message: 'No default settlement detail found' });
      }

      // Mask sensitive data for security
      const maskedDetail = {
        ...defaultDetail,
        accountNumber: defaultDetail.accountNumber ? `****${defaultDetail.accountNumber.slice(-4)}` : undefined,
        upiId: defaultDetail.upiId ? `${defaultDetail.upiId.split('@')[0].slice(0, 3)}***@${defaultDetail.upiId.split('@')[1]}` : undefined,
      };
      
      res.json(maskedDetail);
    } catch (error) {
      console.error('Default settlement detail fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch default settlement detail' });
    }
  });

  app.patch('/api/settlement-details/:id/default', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if the settlement detail exists and is approved
      const userSettlements = await storage.getUserSettlementDetails(userId);
      const settlementDetail = userSettlements.find(s => s.id === req.params.id);
      
      if (!settlementDetail) {
        return res.status(404).json({ message: 'Settlement detail not found' });
      }
      
      if (settlementDetail.status !== 'approved') {
        return res.status(400).json({ message: 'Can only set approved settlement details as default' });
      }
      
      await storage.setDefaultSettlementDetail(userId, req.params.id);
      
      res.json({ message: 'Default settlement detail updated successfully' });
    } catch (error) {
      console.error('Default settlement detail update error:', error);
      res.status(500).json({ message: 'Failed to update default settlement detail' });
    }
  });

  // KYC Routes
  app.get('/api/kyc', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const kycApplication = await storage.getKycByUserId(userId);
      
      if (!kycApplication) {
        return res.status(404).json({ message: 'No KYC application found' });
      }

      // Mask sensitive data for security
      const maskedKyc = {
        ...kycApplication,
        bankDetails: kycApplication.bankDetails ? {
          ...kycApplication.bankDetails,
          accountNumber: `****${(kycApplication.bankDetails as any).accountLast4 || ''}`,
        } : null,
      };
      
      res.json(maskedKyc);
    } catch (error) {
      console.error('KYC fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch KYC application' });
    }
  });

  app.post('/api/kyc', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const validatedData = createKycSchema.parse(req.body);
      
      // Check if user already has a KYC application
      const existingKyc = await storage.getKycByUserId(userId);
      if (existingKyc) {
        return res.status(400).json({ message: 'KYC application already exists for this user' });
      }

      // Encrypt sensitive bank account data
      const { accountNumber, ...bankDetailsWithoutAccount } = validatedData.bankDetails;
      const encryptedBankDetails = {
        ...bankDetailsWithoutAccount,
        accountNumberEncrypted: crypto.createHash('sha256').update(accountNumber).digest('hex'),
        accountLast4: accountNumber.slice(-4),
      };

      const kycApplication = await storage.createKyc(userId, {
        ...validatedData,
        // Convert number fields to strings for database storage
        expectedMonthlyVolume: validatedData.expectedMonthlyVolume.toString(),
        averageTicketSize: validatedData.averageTicketSize.toString(),
        bankDetails: encryptedBankDetails,
      });

      // Update user status to pending KYC review
      await storage.updateUserStatusAfterKycReview(userId, 'pending');

      res.json(kycApplication);
    } catch (error) {
      console.error('KYC creation error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to create KYC application' 
      });
    }
  });

  // Admin KYC Routes
  app.get('/api/admin/kyc', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const status = req.query.status as string;
      const limit = parseInt(req.query.limit as string) || 50;
      
      const kycApplications = await storage.listKyc({ status, limit });
      res.json(kycApplications);
    } catch (error) {
      console.error('Admin KYC list error:', error);
      res.status(500).json({ message: 'Failed to fetch KYC applications' });
    }
  });

  app.patch('/api/admin/kyc/:id', isAuthenticated, requireAdminRoleSession, async (req: any, res) => {
    try {
      const validatedData = reviewKycSchema.parse(req.body);
      const adminId = req.user.claims.sub;
      
      const kycApplication = await storage.reviewKyc(req.params.id, validatedData, adminId);
      
      // Update user status based on KYC approval
      if (validatedData.status === 'approved') {
        await storage.updateUserStatusAfterKycReview(kycApplication.userId, 'active');
      } else if (validatedData.status === 'rejected') {
        await storage.updateUserStatusAfterKycReview(kycApplication.userId, 'pending');
      }
      
      res.json(kycApplication);
    } catch (error) {
      console.error('KYC review error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to review KYC application' 
      });
    }
  });

  // File upload configuration for KYC documents
  const uploadDir = path.join(process.cwd(), 'uploads', 'kyc-documents');
  
  // Ensure upload directory exists
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  // Configure multer for secure file uploads
  const uploadStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir);
    },
    filename: (req: any, file, cb) => {
      // Create secure filename with user ID, timestamp, and original extension
      const userId = req.user?.claims?.sub || 'anonymous';
      const timestamp = Date.now();
      const randomString = crypto.randomBytes(8).toString('hex');
      const extension = path.extname(file.originalname).toLowerCase();
      const filename = `${userId}_${timestamp}_${randomString}${extension}`;
      cb(null, filename);
    }
  });

  // File filter for security
  const fileFilter = (req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    // Allowed file types for KYC documents
    const allowedTypes = [
      'image/jpeg',
      'image/jpg', 
      'image/png',
      'image/webp',
      'application/pdf'
    ];
    
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.pdf'];
    const extension = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(file.mimetype) && allowedExtensions.includes(extension)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG, PNG, WebP and PDF files are allowed.'));
    }
  };

  const upload = multer({ 
    storage: uploadStorage,
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
      files: 1, // Single file upload
    },
    fileFilter: fileFilter
  });

  // Document upload endpoint
  app.post('/api/kyc/upload', isAuthenticated, upload.single('document'), async (req: any, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ message: 'No file uploaded' });
      }

      const { documentType } = req.body;
      
      // Validate document type
      const allowedDocTypes = ['pan', 'aadhaar', 'gst', 'addressProof', 'bankProof', 'incorporation', 'websiteScreenshots'];
      if (!documentType || !allowedDocTypes.includes(documentType)) {
        // Clean up uploaded file if validation fails
        fs.unlinkSync(req.file.path);
        return res.status(400).json({ 
          message: 'Invalid document type. Allowed types: ' + allowedDocTypes.join(', ')
        });
      }

      // Return file information
      const fileInfo = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
        documentType: documentType,
        uploadedAt: new Date().toISOString(),
        url: `/api/kyc/documents/${req.file.filename}` // For downloading later
      };

      res.json({
        message: 'File uploaded successfully',
        file: fileInfo
      });

    } catch (error) {
      // Clean up file if there was an error
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      
      console.error('File upload error:', error);
      res.status(500).json({ 
        message: error instanceof Error ? error.message : 'Failed to upload file' 
      });
    }
  });

  // Document download endpoint for authorized users
  app.get('/api/kyc/documents/:filename', isAuthenticated, async (req: any, res) => {
    try {
      const { filename } = req.params;
      const userId = req.user.claims.sub;
      
      // Security check: only allow users to download their own files or admins
      const isAdmin = req.user.role === 'admin';
      const isOwnFile = filename.startsWith(userId);
      
      if (!isAdmin && !isOwnFile) {
        return res.status(403).json({ message: 'Access denied' });
      }

      const filePath = path.join(uploadDir, filename);
      
      // Check if file exists
      if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: 'File not found' });
      }

      // Send file with proper headers
      res.sendFile(filePath);
      
    } catch (error) {
      console.error('File download error:', error);
      res.status(500).json({ message: 'Failed to download file' });
    }
  });

  // Admin routes
  app.get('/api/admin/stats', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const stats = await storage.getSystemStats();
      res.json(stats);
    } catch (error) {
      console.error('Admin stats error:', error);
      res.status(500).json({ message: 'Failed to fetch admin stats' });
    }
  });

  app.get('/api/admin/gateways', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const gateways = await storage.getGateways();
      
      // Mask implementation types to generic types for user display
      const maskedGateways = gateways.map(gateway => ({
        ...gateway,
        type: GatewayMapper.toGenericType(gateway.type)
      }));
      
      res.json(maskedGateways);
    } catch (error) {
      console.error('Gateways fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch gateways' });
    }
  });

  app.post('/api/admin/gateways', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const validatedData = createGatewaySchema.parse(req.body);
      
      // Map generic type to implementation type for storage
      const implementationType = GatewayMapper.toImplementationType(validatedData.type);
      
      // Encrypt credentials
      const encryptedCredentials = await gatewayService.encryptCredentials(validatedData.credentials);
      
      const gateway = await storage.createGateway({
        ...validatedData,
        type: implementationType, // Store the implementation type in the database
        credentials: encryptedCredentials,
      });

      // Always return generic type regardless of input type
      const responseGateway = {
        ...gateway,
        type: GatewayMapper.toGenericType(gateway.type), // Always return generic type
      };

      res.json(responseGateway);
    } catch (error) {
      console.error('Gateway creation error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to create gateway' 
      });
    }
  });

  // Update gateway status and configuration
  app.patch('/api/admin/gateways/:id', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const gatewayId = req.params.id;
      const updateData = req.body;
      
      // If credentials are being updated, encrypt them
      if (updateData.credentials) {
        updateData.credentials = await gatewayService.encryptCredentials(updateData.credentials);
      }
      
      // Map generic type to implementation type if type is being updated
      if (updateData.type) {
        updateData.type = GatewayMapper.toImplementationType(updateData.type);
      }
      
      const gateway = await storage.updateGateway(gatewayId, updateData);
      
      // Return with generic type
      const responseGateway = {
        ...gateway,
        type: GatewayMapper.toGenericType(gateway.type),
      };
      
      res.json(responseGateway);
    } catch (error) {
      console.error('Gateway update error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to update gateway' 
      });
    }
  });

  // Delete gateway
  app.delete('/api/admin/gateways/:id', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const gatewayId = req.params.id;
      await storage.deleteGateway(gatewayId);
      res.json({ success: true, message: 'Gateway deleted successfully' });
    } catch (error) {
      console.error('Gateway deletion error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to delete gateway' 
      });
    }
  });

  app.get('/api/admin/withdrawals/pending', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const withdrawals = await storage.getPendingWithdrawals();
      res.json(withdrawals);
    } catch (error) {
      console.error('Pending withdrawals fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch pending withdrawals' });
    }
  });

  app.patch('/api/admin/withdrawals/:id', isAuthenticated, requireAdminRoleSession, async (req: any, res) => {
    try {
      const { status, rejectionReason } = req.body;
      const adminId = req.user.claims.sub;
      
      const updates: any = { status };
      
      if (status === 'approved') {
        updates.approvedBy = adminId;
        updates.approvedAt = new Date();
      } else if (status === 'rejected') {
        updates.rejectionReason = rejectionReason;
      }

      const withdrawal = await storage.updateWithdrawal(req.params.id, updates);
      res.json(withdrawal);
    } catch (error) {
      console.error('Withdrawal update error:', error);
      res.status(500).json({ message: 'Failed to update withdrawal' });
    }
  });

  app.get('/api/admin/settlement-details/pending', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const settlementDetails = await storage.getPendingSettlementDetails();
      res.json(settlementDetails);
    } catch (error) {
      console.error('Pending settlement details fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch pending settlement details' });
    }
  });

  app.patch('/api/admin/settlement-details/:id', isAuthenticated, requireAdminRoleSession, async (req: any, res) => {
    try {
      const { status, rejectionReason } = req.body;
      const adminId = req.user.claims.sub;
      
      const updates: any = { status };
      
      if (status === 'approved') {
        updates.approvedBy = adminId;
        updates.approvedAt = new Date();
      } else if (status === 'rejected') {
        updates.rejectionReason = rejectionReason;
      }

      const settlementDetail = await storage.updateSettlementDetail(req.params.id, updates);
      res.json(settlementDetail);
    } catch (error) {
      console.error('Settlement detail update error:', error);
      res.status(500).json({ message: 'Failed to update settlement detail' });
    }
  });

  app.get('/api/admin/transactions', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const transactions = await storage.getAllTransactions(limit);
      res.json(transactions);
    } catch (error) {
      console.error('Admin transactions fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch transactions' });
    }
  });

  // Payment callbacks (no authentication required)
  app.post('/api/webhooks/payment/:gatewayType', async (req, res) => {
    try {
      const { gatewayType } = req.params;
      const transactionId = req.body.transactionId || req.body.orderId;
      
      if (!transactionId) {
        return res.status(400).json({ message: 'Transaction ID is required' });
      }

      await paymentService.handlePaymentCallback(transactionId, req.body);
      
      res.json({ success: true });
    } catch (error) {
      console.error('Payment callback error:', error);
      res.status(500).json({ message: 'Callback processing failed' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Initialize default gateways with provided credentials
// Initialize demo users for testing
async function initializeDemoUsers() {
  try {
    // Check if demo users already exist
    const demoUser = await storage.getUserByUsername('Easetap2025');
    const demoAdmin = await storage.getUserByUsername('admindemo');

    if (!demoUser) {
      console.log('Creating demo user...');
      const hashedPassword = await bcrypt.hash('Magic@0077', 10);
      await storage.createUserWithPassword({
        username: 'Easetap2025',
        email: 'easetap2025@demo.com',
        passwordHash: hashedPassword,
        role: 'user',
        firstName: 'Demo',
        lastName: 'User',
      });
      console.log('Demo user created successfully');
    }

    if (!demoAdmin) {
      console.log('Creating demo admin...');
      const hashedPassword = await bcrypt.hash('Sakku@5594', 10);
      await storage.createUserWithPassword({
        username: 'admindemo',
        email: 'admindemo@demo.com',
        passwordHash: hashedPassword,
        role: 'admin',
        firstName: 'Demo',
        lastName: 'Admin',
      });
      console.log('Demo admin created successfully');
    }

    // Create additional demo users
    const additionalDemoUsers = [
      { username: 'user1demo', password: 'pass1@123', email: 'user1demo@demo.com', firstName: 'User1', lastName: 'Demo' },
      { username: 'user2demo', password: 'pass2@123', email: 'user2demo@demo.com', firstName: 'User2', lastName: 'Demo' },
      { username: 'user3demo', password: 'pass3@123', email: 'user3demo@demo.com', firstName: 'User3', lastName: 'Demo' },
      { username: 'user4demo', password: 'pass4@123', email: 'user4demo@demo.com', firstName: 'User4', lastName: 'Demo' }
    ];

    for (const userData of additionalDemoUsers) {
      const existingUser = await storage.getUserByUsername(userData.username);
      if (!existingUser) {
        console.log(`Creating ${userData.username}...`);
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        await storage.createUserWithPassword({
          username: userData.username,
          email: userData.email,
          passwordHash: hashedPassword,
          role: 'user',
          firstName: userData.firstName,
          lastName: userData.lastName,
        });
        console.log(`${userData.username} created successfully`);
      }
    }
  } catch (error) {
    console.error('Error initializing demo users:', error);
  }
}

async function initializeDefaultGateways() {
  try {
    const existingGateways = await storage.getGateways();
    
    if (existingGateways.length === 0) {
      // PayU Gateway
      const payuCredentials = await gatewayService.encryptCredentials({
        clientId: process.env.PAYU_CLIENT_ID || '3fc8c89082451d6fdb530a7adf2d2ee23f5b4ae236e970cce94508316d49b8ad',
        clientSecret: process.env.PAYU_CLIENT_SECRET || 'bfdf6b948913679b150731ce6a56b2a7fee52d8e76fcf3d2a22785714a808ab1',
      });

      await storage.createGateway({
        name: 'PayU Production Gateway',
        type: 'payu',
        companyName: 'Default Company',
        apiUrl: 'https://secure.payu.in',
        credentials: payuCredentials,
        status: 'active',
        priority: 1,
        isTestMode: false,
      });

      // Cashfree Gateway
      const cashfreeCredentials = await gatewayService.encryptCredentials({
        clientId: process.env.CASHFREE_CLIENT_ID || 'CF973942D30F1L6BHETC73FTEM80',
        clientSecret: process.env.CASHFREE_CLIENT_SECRET || 'cfsk_ma_prod_f237e40f2ec027df54656670cdcf23b3_247e4de5',
      });

      await storage.createGateway({
        name: 'Cashfree Production Gateway',
        type: 'cashfree',
        companyName: 'Default Company',
        apiUrl: 'https://api.cashfree.com/pg',
        credentials: cashfreeCredentials,
        status: 'active',
        priority: 1,
        isTestMode: false,
      });

      console.log('Default gateways initialized successfully');
    }
  } catch (error) {
    console.error('Failed to initialize default gateways:', error);
  }
}
