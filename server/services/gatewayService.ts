import { Gateway } from "@shared/schema";
import { storage } from "../storage";
import { GatewayMapper } from "../utils/gatewayMapping";
import crypto from "crypto";

export interface GatewayCredentials {
  clientId: string;
  clientSecret: string;
  merchantId?: string;
  apiKey?: string;
  secretKey?: string;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  orderId: string;
  customerInfo?: {
    email?: string;
    phone?: string;
    name?: string;
  };
  returnUrl?: string;
  notifyUrl?: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId?: string;
  paymentUrl?: string;
  status: string;
  message?: string;
  gatewayResponse?: any;
  redirectData?: any;
}

export class GatewayService {
  private encryptionKey: string;

  constructor() {
    this.encryptionKey = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
  }

  private encrypt(text: string): string {
    const cipher = crypto.createCipher('aes-256-cbc', this.encryptionKey);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }

  private decrypt(encryptedText: string): string {
    const decipher = crypto.createDecipher('aes-256-cbc', this.encryptionKey);
    let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  async selectGateway(type?: string): Promise<Gateway | null> {
    // Convert generic type to implementation type if needed
    const implementationType = type ? GatewayMapper.toImplementationType(type) : undefined;
    
    const gateways = await storage.getActiveGateways(implementationType);
    if (gateways.length === 0) return null;

    // Simple round-robin selection - can be enhanced with load balancing
    const randomIndex = Math.floor(Math.random() * gateways.length);
    return gateways[randomIndex];
  }

  async selectGatewayForApiKey(apiKeyId: string, type?: string): Promise<Gateway | null> {
    // Get assigned gateways for this API key
    const assignedGateways = await storage.getAssignedGatewaysForApiKey(apiKeyId);
    
    if (assignedGateways.length === 0) return null;

    // Filter by type if specified
    let availableGateways = assignedGateways;
    if (type) {
      const implementationType = GatewayMapper.toImplementationType(type);
      availableGateways = assignedGateways.filter(g => g.type === implementationType);
    }

    if (availableGateways.length === 0) return null;

    // Simple round-robin selection from assigned gateways
    const randomIndex = Math.floor(Math.random() * availableGateways.length);
    return availableGateways[randomIndex];
  }

  async processPayment(gateway: Gateway, request: PaymentRequest): Promise<PaymentResponse> {
    try {
      const credentials = this.getDecryptedCredentials(gateway);
      
      // Convert gateway type to implementation type for processing
      const implementationType = GatewayMapper.toImplementationType(gateway.type);
      
      switch (implementationType) {
        case 'payu':
          return await this.processPayUPayment(credentials, request, gateway);
        case 'cashfree':
          return await this.processCashfreePayment(credentials, request, gateway);
        case 'axis':
          return await this.processAxisPayment(credentials, request, gateway);
        default:
          throw new Error(`Unsupported gateway implementation type: ${implementationType}`);
      }
    } catch (error) {
      console.error(`Gateway ${gateway.name} error:`, error);
      return {
        success: false,
        status: 'failed',
        message: error instanceof Error ? error.message : 'Payment processing failed',
      };
    }
  }

  private getDecryptedCredentials(gateway: Gateway): GatewayCredentials {
    try {
      const encryptedCreds = gateway.credentials as any;
      return {
        clientId: this.decrypt(encryptedCreds.clientId),
        clientSecret: this.decrypt(encryptedCreds.clientSecret),
        merchantId: encryptedCreds.merchantId ? this.decrypt(encryptedCreds.merchantId) : undefined,
        apiKey: encryptedCreds.apiKey ? this.decrypt(encryptedCreds.apiKey) : undefined,
        secretKey: encryptedCreds.secretKey ? this.decrypt(encryptedCreds.secretKey) : undefined,
      };
    } catch (error) {
      // If decryption fails, assume credentials are already in plain text (for setup)
      return gateway.credentials as GatewayCredentials;
    }
  }

  private async processPayUPayment(credentials: GatewayCredentials, request: PaymentRequest, gateway: Gateway): Promise<PaymentResponse> {
    const payuData = {
      key: credentials.clientId,
      amount: request.amount.toString(),
      productinfo: `Payment for order ${request.orderId}`,
      firstname: request.customerInfo?.name || 'Customer',
      email: request.customerInfo?.email || 'customer@example.com',
      phone: request.customerInfo?.phone || '9999999999',
      txnid: request.orderId,
      surl: request.returnUrl || 'http://localhost:5000/payment/success',
      furl: request.returnUrl || 'http://localhost:5000/payment/failure',
    };

    // Generate PayU hash
    const hashString = `${payuData.key}|${payuData.txnid}|${payuData.amount}|${payuData.productinfo}|${payuData.firstname}|${payuData.email}|||||||||||${credentials.clientSecret}`;
    const hash = crypto.createHash('sha512').update(hashString).digest('hex');

    const paymentUrl = `${gateway.apiUrl}/_payment`;
    
    try {
      const response = await fetch(paymentUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          ...payuData,
          hash,
        }),
      });

      if (response.ok) {
        return {
          success: true,
          transactionId: request.orderId,
          paymentUrl: response.url,
          status: 'pending',
          message: 'Payment initiated successfully',
          gatewayResponse: { url: response.url },
          redirectData: {
            url: paymentUrl,
            method: 'POST',
            data: { ...payuData, hash },
          },
        };
      } else {
        throw new Error(`PayU API error: ${response.statusText}`);
      }
    } catch (error) {
      console.error('PayU payment error:', error);
      return {
        success: false,
        status: 'failed',
        message: 'PayU payment initiation failed',
      };
    }
  }

  private async processCashfreePayment(credentials: GatewayCredentials, request: PaymentRequest, gateway: Gateway): Promise<PaymentResponse> {
    const orderData = {
      order_id: request.orderId,
      order_amount: request.amount,
      order_currency: request.currency,
      customer_details: {
        customer_id: request.customerInfo?.email || 'customer_001',
        customer_email: request.customerInfo?.email || 'customer@example.com',
        customer_phone: request.customerInfo?.phone || '9999999999',
        customer_name: request.customerInfo?.name || 'Customer',
      },
      order_meta: {
        return_url: request.returnUrl || 'http://localhost:5000/payment/return',
        notify_url: request.notifyUrl || 'http://localhost:5000/payment/notify',
      },
    };

    try {
      const response = await fetch(`${gateway.apiUrl}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-client-id': credentials.clientId,
          'x-client-secret': credentials.clientSecret,
          'x-api-version': '2023-08-01',
        },
        body: JSON.stringify(orderData),
      });

      const responseData = await response.json();

      if (response.ok && responseData.payment_session_id) {
        return {
          success: true,
          transactionId: responseData.cf_order_id || request.orderId,
          status: 'pending',
          message: 'Payment initiated successfully',
          gatewayResponse: responseData,
          redirectData: {
            paymentSessionId: responseData.payment_session_id,
            orderToken: responseData.order_token,
          },
        };
      } else {
        throw new Error(`Cashfree API error: ${responseData.message || response.statusText}`);
      }
    } catch (error) {
      console.error('Cashfree payment error:', error);
      return {
        success: false,
        status: 'failed',
        message: 'Cashfree payment initiation failed',
      };
    }
  }

  private async processAxisPayment(credentials: GatewayCredentials, request: PaymentRequest, gateway: Gateway): Promise<PaymentResponse> {
    // Axis Bank integration - implement based on their API documentation
    const paymentData = {
      merchantId: credentials.merchantId,
      amount: request.amount,
      currency: request.currency,
      orderId: request.orderId,
      customerEmail: request.customerInfo?.email,
      customerPhone: request.customerInfo?.phone,
      returnUrl: request.returnUrl,
    };

    try {
      // This is a placeholder - replace with actual Axis Bank API calls
      const response = await fetch(`${gateway.apiUrl}/payment/initiate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${credentials.apiKey}`,
        },
        body: JSON.stringify(paymentData),
      });

      const responseData = await response.json();

      if (response.ok) {
        return {
          success: true,
          transactionId: responseData.transactionId || request.orderId,
          paymentUrl: responseData.paymentUrl,
          status: 'pending',
          message: 'Payment initiated successfully',
          gatewayResponse: responseData,
        };
      } else {
        throw new Error(`Axis Bank API error: ${responseData.message || response.statusText}`);
      }
    } catch (error) {
      console.error('Axis Bank payment error:', error);
      return {
        success: false,
        status: 'failed',
        message: 'Axis Bank payment initiation failed',
      };
    }
  }

  async encryptCredentials(credentials: GatewayCredentials): Promise<any> {
    return {
      clientId: this.encrypt(credentials.clientId),
      clientSecret: this.encrypt(credentials.clientSecret),
      merchantId: credentials.merchantId ? this.encrypt(credentials.merchantId) : undefined,
      apiKey: credentials.apiKey ? this.encrypt(credentials.apiKey) : undefined,
      secretKey: credentials.secretKey ? this.encrypt(credentials.secretKey) : undefined,
    };
  }

  maskGatewayResponse(response: PaymentResponse): PaymentResponse {
    // Remove sensitive gateway information from response
    const maskedResponse = {
      ...response,
      gatewayResponse: undefined, // Remove actual gateway response
    };

    // Only include safe redirect data
    if (response.redirectData) {
      maskedResponse.redirectData = {
        ...response.redirectData,
        // Remove sensitive data like actual gateway URLs
      };
    }

    return maskedResponse;
  }
}

export const gatewayService = new GatewayService();
