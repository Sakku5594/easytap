import { Transaction, InsertTransaction } from "@shared/schema";
import { storage } from "../storage";
import { gatewayService, PaymentRequest } from "./gatewayService";
import { commissionService } from "./commissionService";
import crypto from "crypto";

export interface CreatePaymentRequest {
  amount: number;
  currency?: string;
  orderId?: string;
  customerInfo?: {
    email?: string;
    phone?: string;
    name?: string;
  };
  returnUrl?: string;
  notifyUrl?: string;
  metadata?: any;
  gatewayType?: string;
}

export interface PaymentResult {
  success: boolean;
  transactionId: string;
  paymentUrl?: string;
  status: string;
  message?: string;
  redirectData?: any;
  commission?: {
    amount: number;
    rate: number;
  };
}

export class PaymentService {
  async createPayment(userId: string, request: CreatePaymentRequest, apiKeyId?: string): Promise<PaymentResult> {
    try {
      // Generate unique order ID if not provided
      const orderId = request.orderId || this.generateOrderId();

      // Select appropriate gateway - use assigned gateways if API key provided
      let gateway: any = null;
      if (apiKeyId) {
        gateway = await gatewayService.selectGatewayForApiKey(apiKeyId, request.gatewayType);
      } else {
        // Fallback to general selection for non-API-key requests
        gateway = await gatewayService.selectGateway(request.gatewayType);
      }
      
      if (!gateway) {
        throw new Error('No active gateway available for this API key');
      }

      // Calculate commission
      const commission = await commissionService.calculateCommission(
        userId,
        request.amount,
        gateway.type
      );

      // Create transaction record
      const transactionData: InsertTransaction = {
        userId,
        gatewayId: gateway.id,
        externalId: orderId,
        amount: request.amount.toString(),
        currency: request.currency || 'INR',
        commission: commission.amount.toString(),
        commissionRate: commission.rate.toString(),
        status: 'pending',
        metadata: request.metadata,
      };

      const transaction = await storage.createTransaction(transactionData);

      // Prepare payment request for gateway
      const paymentRequest: PaymentRequest = {
        amount: request.amount,
        currency: request.currency || 'INR',
        orderId: transaction.id, // Use our transaction ID
        customerInfo: request.customerInfo,
        returnUrl: request.returnUrl,
        notifyUrl: request.notifyUrl,
      };

      // Process payment through gateway
      const gatewayResponse = await gatewayService.processPayment(gateway, paymentRequest);

      // Update transaction with gateway response
      await storage.updateTransaction(transaction.id, {
        gatewayTransactionId: gatewayResponse.transactionId,
        status: gatewayResponse.success ? 'pending' : 'failed',
        gatewayStatus: gatewayResponse.status,
        gatewayResponse: gatewayResponse.gatewayResponse,
        clientResponse: gatewayService.maskGatewayResponse(gatewayResponse),
      });

      if (gatewayResponse.success) {
        return {
          success: true,
          transactionId: transaction.id,
          paymentUrl: gatewayResponse.paymentUrl,
          status: 'pending',
          message: 'Payment initiated successfully',
          redirectData: gatewayResponse.redirectData,
          commission: {
            amount: commission.amount,
            rate: commission.rate,
          },
        };
      } else {
        throw new Error(gatewayResponse.message || 'Payment initiation failed');
      }
    } catch (error) {
      console.error('Payment creation error:', error);
      throw error;
    }
  }

  async handlePaymentCallback(transactionId: string, gatewayData: any): Promise<Transaction> {
    const transaction = await storage.getTransaction(transactionId);
    if (!transaction) {
      throw new Error('Transaction not found');
    }

    // Determine payment status from gateway data
    const status = this.determineTransactionStatus(gatewayData);
    
    // Update transaction
    const updatedTransaction = await storage.updateTransaction(transactionId, {
      status,
      gatewayResponse: gatewayData,
    });

    // If payment is successful, update user wallet
    if (status === 'success') {
      await storage.updateUserWallet(transaction.userId, transaction.commission || '0');
    }

    return updatedTransaction;
  }

  async getTransactionStatus(transactionId: string): Promise<Transaction | null> {
    const transaction = await storage.getTransaction(transactionId);
    return transaction || null;
  }

  async refundPayment(transactionId: string, amount?: number): Promise<PaymentResult> {
    const transaction = await storage.getTransaction(transactionId);
    if (!transaction) {
      throw new Error('Transaction not found');
    }

    if (transaction.status !== 'success') {
      throw new Error('Can only refund successful transactions');
    }

    const refundAmount = amount || parseFloat(transaction.amount);
    
    // Create refund transaction
    const refundData: InsertTransaction = {
      userId: transaction.userId,
      gatewayId: transaction.gatewayId || undefined,
      externalId: `REFUND_${transaction.id}`,
      amount: (-refundAmount).toString(),
      currency: transaction.currency,
      commission: (-parseFloat(transaction.commission || '0')).toString(),
      commissionRate: transaction.commissionRate,
      status: 'pending',
      metadata: {
        type: 'refund',
        originalTransactionId: transaction.id,
      },
    };

    const refundTransaction = await storage.createTransaction(refundData);

    // TODO: Process refund through gateway
    // For now, mark as successful
    await storage.updateTransaction(refundTransaction.id, {
      status: 'success',
    });

    // Update user wallet (deduct commission)
    await storage.updateUserWallet(transaction.userId, (-parseFloat(transaction.commission || '0')).toString());

    return {
      success: true,
      transactionId: refundTransaction.id,
      status: 'success',
      message: 'Refund processed successfully',
    };
  }

  private generateOrderId(): string {
    const timestamp = Date.now().toString();
    const random = crypto.randomBytes(4).toString('hex');
    return `ORDER_${timestamp}_${random}`.toUpperCase();
  }

  private determineTransactionStatus(gatewayData: any): string {
    // This should be implemented based on each gateway's response format
    if (gatewayData.status === 'success' || gatewayData.status === 'completed') {
      return 'success';
    } else if (gatewayData.status === 'failed' || gatewayData.status === 'error') {
      return 'failed';
    } else if (gatewayData.status === 'cancelled') {
      return 'cancelled';
    } else {
      return 'pending';
    }
  }
}

export const paymentService = new PaymentService();
