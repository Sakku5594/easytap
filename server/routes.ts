import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, requireAdminRoleSession } from "./replitAuth";
import { authenticateApiKey, rateLimitApiKey, ApiAuthenticatedRequest } from "./middleware/apiAuth";
import { paymentService } from "./services/paymentService";
import { gatewayService } from "./services/gatewayService";
import { commissionService } from "./services/commissionService";
import crypto from "crypto";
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
  bankDetails: z.object({
    accountNumber: z.string(),
    ifscCode: z.string(),
    accountHolderName: z.string(),
    bankName: z.string(),
  }),
});

const createGatewaySchema = z.object({
  name: z.string().min(1),
  type: z.enum(['payu', 'cashfree', 'axis']),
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

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Initialize default gateways
  await initializeDefaultGateways();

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

  // Public API routes (require API key authentication)
  app.post('/api/v1/payments', authenticateApiKey, rateLimitApiKey(100), async (req: ApiAuthenticatedRequest, res) => {
    try {
      const validatedData = createPaymentSchema.parse(req.body);
      const result = await paymentService.createPayment(req.apiAuth!.userId, validatedData);
      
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

      const withdrawal = await storage.createWithdrawal({
        userId,
        amount: validatedData.amount.toString(),
        bankDetails: validatedData.bankDetails,
      });

      res.json(withdrawal);
    } catch (error) {
      console.error('Withdrawal creation error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to create withdrawal request' 
      });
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
      res.json(gateways);
    } catch (error) {
      console.error('Gateways fetch error:', error);
      res.status(500).json({ message: 'Failed to fetch gateways' });
    }
  });

  app.post('/api/admin/gateways', isAuthenticated, requireAdminRoleSession, async (req, res) => {
    try {
      const validatedData = createGatewaySchema.parse(req.body);
      
      // Encrypt credentials
      const encryptedCredentials = await gatewayService.encryptCredentials(validatedData.credentials);
      
      const gateway = await storage.createGateway({
        ...validatedData,
        credentials: encryptedCredentials,
      });

      res.json(gateway);
    } catch (error) {
      console.error('Gateway creation error:', error);
      res.status(400).json({ 
        message: error instanceof Error ? error.message : 'Failed to create gateway' 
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
