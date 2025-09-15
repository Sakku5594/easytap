import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { storage } from '../storage';

export interface ApiAuthenticatedRequest extends Request {
  apiAuth?: {
    userId: string;
    apiKey: {
      id: string;
      name: string;
      environment: string;
    };
  };
}

export const authenticateApiKey = async (
  req: ApiAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'API key required. Please provide a valid API key in the Authorization header.',
      });
    }

    const apiKey = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    // Hash the provided API key to compare with stored hash
    const keyHash = crypto.createHash('sha256').update(apiKey).digest('hex');
    
    // Find the API key in the database
    const storedApiKey = await storage.getApiKeyByHash(keyHash);
    
    if (!storedApiKey) {
      return res.status(401).json({
        success: false,
        error: 'Invalid API key. Please check your API key and try again.',
      });
    }

    // Update last used timestamp
    await storage.updateApiKeyLastUsed(storedApiKey.id);
    
    // Get user information
    const user = await storage.getUser(storedApiKey.userId);
    
    if (!user || user.status !== 'active') {
      return res.status(401).json({
        success: false,
        error: 'User account is not active. Please contact support.',
      });
    }

    // Attach API key authentication info to request
    req.apiAuth = {
      userId: user.id,
      apiKey: {
        id: storedApiKey.id,
        name: storedApiKey.name,
        environment: storedApiKey.environment,
      },
    };

    // Log API usage
    await storage.createApiLog({
      userId: user.id,
      apiKeyId: storedApiKey.id,
      endpoint: req.originalUrl,
      method: req.method,
      requestPayload: req.body,
      responsePayload: null, // Will be updated by response middleware
      statusCode: 200, // Will be updated by response middleware
      responseTime: 0, // Will be calculated by response middleware
      ipAddress: req.ip || req.connection.remoteAddress || 'unknown',
      userAgent: req.get('User-Agent') || '',
    });

    next();
  } catch (error) {
    console.error('API authentication error:', error);
    res.status(500).json({
      success: false,
      error: 'Authentication service error. Please try again later.',
    });
  }
};

export const requireAdminRole = async (
  req: ApiAuthenticatedRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.apiAuth) {
      return res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
    }

    const user = await storage.getUser(req.apiAuth.userId);
    
    if (!user || user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Admin access required',
      });
    }

    next();
  } catch (error) {
    console.error('Admin role check error:', error);
    res.status(500).json({
      success: false,
      error: 'Authorization service error',
    });
  }
};

// Rate limiting middleware
const requestCounts = new Map<string, { count: number; resetTime: number }>();

export const rateLimitApiKey = (requestsPerMinute: number = 100) => {
  return (req: ApiAuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.apiAuth) {
      return next(); // Let auth middleware handle this
    }

    const key = req.apiAuth.apiKey.id;
    const now = Date.now();
    const windowStart = Math.floor(now / 60000) * 60000; // 1-minute window

    const existing = requestCounts.get(key);
    
    if (!existing || existing.resetTime < windowStart) {
      requestCounts.set(key, { count: 1, resetTime: windowStart + 60000 });
      return next();
    }

    if (existing.count >= requestsPerMinute) {
      return res.status(429).json({
        success: false,
        error: 'Rate limit exceeded. Please try again later.',
        retryAfter: Math.ceil((existing.resetTime - now) / 1000),
      });
    }

    existing.count++;
    next();
  };
};
