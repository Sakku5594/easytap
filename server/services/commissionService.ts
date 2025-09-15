import { storage } from "../storage";

export interface CommissionCalculation {
  amount: number;
  rate: number;
  flatFee: number;
  totalCommission: number;
}

export class CommissionService {
  async calculateCommission(
    userId: string,
    transactionAmount: number,
    gatewayType?: string
  ): Promise<{ amount: number; rate: number }> {
    try {
      // Get user-specific commission config
      let config = await storage.getCommissionConfig(userId, gatewayType);
      
      // If no user-specific config, get default config
      if (!config) {
        config = await storage.getCommissionConfig('default', gatewayType);
      }
      
      // Default commission rates if no config found
      const defaultRates = {
        payu: { percentage: 0.02, flatFee: 0 }, // 2%
        cashfree: { percentage: 0.025, flatFee: 0 }, // 2.5%
        axis: { percentage: 0.018, flatFee: 0 }, // 1.8%
        default: { percentage: 0.02, flatFee: 0 }, // 2%
      };
      
      const rate = config 
        ? parseFloat(config.percentage || '0') 
        : defaultRates[gatewayType as keyof typeof defaultRates]?.percentage || defaultRates.default.percentage;
      
      const flatFee = config 
        ? parseFloat(config.flatFee || '0') 
        : defaultRates[gatewayType as keyof typeof defaultRates]?.flatFee || defaultRates.default.flatFee;
      
      // Calculate commission
      const percentageCommission = transactionAmount * rate;
      const totalCommission = percentageCommission + flatFee;
      
      // Check min/max limits if configured
      let finalCommission = totalCommission;
      
      if (config?.minAmount && totalCommission < parseFloat(config.minAmount)) {
        finalCommission = parseFloat(config.minAmount);
      }
      
      if (config?.maxAmount && totalCommission > parseFloat(config.maxAmount)) {
        finalCommission = parseFloat(config.maxAmount);
      }
      
      return {
        amount: Math.round(finalCommission * 100) / 100, // Round to 2 decimal places
        rate: rate,
      };
    } catch (error) {
      console.error('Commission calculation error:', error);
      // Return default commission on error
      return {
        amount: Math.round(transactionAmount * 0.02 * 100) / 100,
        rate: 0.02,
      };
    }
  }

  async createCommissionConfig(
    userId: string,
    gatewayType: string | null,
    percentage: number,
    flatFee: number,
    minAmount?: number,
    maxAmount?: number
  ) {
    return await storage.createCommissionConfig({
      userId,
      gatewayType,
      percentage: percentage.toString(),
      flatFee: flatFee.toString(),
      minAmount: minAmount?.toString(),
      maxAmount: maxAmount?.toString(),
      isActive: true,
      effectiveDate: new Date(),
    });
  }

  async updateCommissionConfig(
    configId: string,
    updates: {
      percentage?: number;
      flatFee?: number;
      minAmount?: number;
      maxAmount?: number;
      isActive?: boolean;
    }
  ) {
    const updateData: any = {};
    
    if (updates.percentage !== undefined) {
      updateData.percentage = updates.percentage.toString();
    }
    if (updates.flatFee !== undefined) {
      updateData.flatFee = updates.flatFee.toString();
    }
    if (updates.minAmount !== undefined) {
      updateData.minAmount = updates.minAmount.toString();
    }
    if (updates.maxAmount !== undefined) {
      updateData.maxAmount = updates.maxAmount.toString();
    }
    if (updates.isActive !== undefined) {
      updateData.isActive = updates.isActive;
    }
    
    return await storage.updateCommissionConfig(configId, updateData);
  }

  async getCommissionReport(userId: string, startDate?: Date, endDate?: Date) {
    // This would need to be implemented with date range filtering
    const userStats = await storage.getUserStats(userId);
    return {
      totalCommissionEarned: userStats.commissionEarned,
      totalTransactions: userStats.totalTransactions,
      averageCommissionPerTransaction: userStats.totalTransactions > 0 
        ? parseFloat(userStats.commissionEarned) / userStats.totalTransactions 
        : 0,
    };
  }
}

export const commissionService = new CommissionService();
