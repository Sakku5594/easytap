import {
  users,
  gateways,
  apiKeys,
  transactions,
  withdrawals,
  settlementDetails,
  apiLogs,
  commissionConfigs,
  kycApplications,
  type User,
  type UpsertUser,
  type Gateway,
  type InsertGateway,
  type ApiKey,
  type InsertApiKey,
  type Transaction,
  type InsertTransaction,
  type Withdrawal,
  type InsertWithdrawal,
  type SettlementDetail,
  type InsertSettlementDetail,
  type ApiLog,
  type CommissionConfig,
  type InsertCommissionConfig,
  type KycApplication,
  type InsertKycApplication,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, inArray } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByMobile(mobile: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  createUserWithPassword(userData: { username: string; email?: string; mobile?: string; passwordHash: string; role?: string; firstName?: string; lastName?: string }): Promise<User>;
  updateUserWallet(userId: string, amount: string): Promise<void>;

  // Gateway operations
  getGateways(): Promise<Gateway[]>;
  getActiveGateways(type?: string): Promise<Gateway[]>;
  getGateway(id: string): Promise<Gateway | undefined>;
  createGateway(gateway: InsertGateway): Promise<Gateway>;
  updateGateway(id: string, updates: Partial<InsertGateway>): Promise<Gateway>;
  deleteGateway(id: string): Promise<void>;

  // API Key operations
  getUserApiKeys(userId: string): Promise<ApiKey[]>;
  getApiKeyByHash(keyHash: string): Promise<ApiKey | undefined>;
  createApiKey(apiKey: InsertApiKey & { keyHash: string; keyPrefix: string }): Promise<ApiKey>;
  revokeApiKey(id: string): Promise<void>;
  updateApiKeyLastUsed(id: string): Promise<void>;

  // Transaction operations
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  getTransaction(id: string): Promise<Transaction | undefined>;
  updateTransaction(id: string, updates: Partial<InsertTransaction>): Promise<Transaction>;
  getUserTransactions(userId: string, limit?: number): Promise<Transaction[]>;
  getAllTransactions(limit?: number): Promise<Transaction[]>;
  getTransactionsByStatus(status: string): Promise<Transaction[]>;

  // Withdrawal operations
  createWithdrawal(withdrawal: InsertWithdrawal): Promise<Withdrawal>;
  getUserWithdrawals(userId: string): Promise<Withdrawal[]>;
  getPendingWithdrawals(): Promise<Withdrawal[]>;
  updateWithdrawal(id: string, updates: Partial<Withdrawal>): Promise<Withdrawal>;

  // Settlement Details operations
  createSettlementDetail(detail: InsertSettlementDetail): Promise<SettlementDetail>;
  getUserSettlementDetails(userId: string): Promise<SettlementDetail[]>;
  getApprovedSettlementDetails(userId: string): Promise<SettlementDetail[]>;
  getPendingSettlementDetails(): Promise<SettlementDetail[]>;
  updateSettlementDetail(id: string, updates: Partial<SettlementDetail>): Promise<SettlementDetail>;
  setDefaultSettlementDetail(userId: string, detailId: string): Promise<void>;

  // API Logs
  createApiLog(log: Omit<ApiLog, 'id' | 'createdAt'>): Promise<void>;
  getApiLogs(userId?: string, limit?: number): Promise<ApiLog[]>;

  // Commission Config
  getCommissionConfig(userId: string, gatewayType?: string): Promise<CommissionConfig | undefined>;
  createCommissionConfig(config: InsertCommissionConfig): Promise<CommissionConfig>;
  updateCommissionConfig(id: string, updates: Partial<InsertCommissionConfig>): Promise<CommissionConfig>;

  // KYC operations
  createKyc(userId: string, data: InsertKycApplication): Promise<KycApplication>;
  getKycByUserId(userId: string): Promise<KycApplication | undefined>;
  listKyc(options?: { status?: string; limit?: number }): Promise<KycApplication[]>;
  reviewKyc(id: string, updates: {
    status: 'approved' | 'rejected';
    rejectionReason?: string;
    allowedGatewayTypes?: string[];
  }, adminId: string): Promise<KycApplication>;
  updateUserStatusAfterKycReview(userId: string, status: 'active' | 'pending'): Promise<void>;

  // Analytics
  getUserStats(userId: string): Promise<{
    totalTransactions: number;
    successfulTransactions: number;
    totalVolume: string;
    commissionEarned: string;
  }>;
  getSystemStats(): Promise<{
    totalUsers: number;
    activeGateways: number;
    totalGateways: number;
    pendingWithdrawals: number;
    todayTransactions: number;
    successRate: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async getUserByMobile(mobile: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.mobile, mobile));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUserWithPassword(userData: {
    username: string;
    email?: string;
    mobile?: string;
    passwordHash: string;
    role?: string;
    firstName?: string;
    lastName?: string;
  }): Promise<User> {
    const [user] = await db
      .insert(users)
      .values({
        username: userData.username,
        email: userData.email,
        mobile: userData.mobile,
        passwordHash: userData.passwordHash,
        role: userData.role || 'user',
        firstName: userData.firstName,
        lastName: userData.lastName,
        status: 'active',
      })
      .returning();
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserWallet(userId: string, amount: string): Promise<void> {
    await db
      .update(users)
      .set({
        walletBalance: sql`${users.walletBalance} + ${amount}`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // Gateway operations
  async getGateways(): Promise<Gateway[]> {
    return await db.select().from(gateways).orderBy(gateways.priority, gateways.name);
  }

  async getActiveGateways(type?: string): Promise<Gateway[]> {
    const conditions = [eq(gateways.status, 'active')];
    if (type) {
      conditions.push(eq(gateways.type, type));
    }
    return await db
      .select()
      .from(gateways)
      .where(and(...conditions))
      .orderBy(gateways.priority, gateways.name);
  }

  async getGateway(id: string): Promise<Gateway | undefined> {
    const [gateway] = await db.select().from(gateways).where(eq(gateways.id, id));
    return gateway;
  }

  async createGateway(gateway: InsertGateway): Promise<Gateway> {
    const [created] = await db.insert(gateways).values(gateway).returning();
    return created;
  }

  async updateGateway(id: string, updates: Partial<InsertGateway>): Promise<Gateway> {
    const [updated] = await db
      .update(gateways)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(gateways.id, id))
      .returning();
    return updated;
  }

  async deleteGateway(id: string): Promise<void> {
    await db.delete(gateways).where(eq(gateways.id, id));
  }

  // API Key operations
  async getUserApiKeys(userId: string): Promise<ApiKey[]> {
    return await db
      .select()
      .from(apiKeys)
      .where(eq(apiKeys.userId, userId))
      .orderBy(desc(apiKeys.createdAt));
  }

  async getApiKeyByHash(keyHash: string): Promise<ApiKey | undefined> {
    const [apiKey] = await db
      .select()
      .from(apiKeys)
      .where(and(eq(apiKeys.keyHash, keyHash), eq(apiKeys.status, 'active')));
    return apiKey;
  }

  async createApiKey(apiKeyData: InsertApiKey & { keyHash: string; keyPrefix: string }): Promise<ApiKey> {
    const [created] = await db.insert(apiKeys).values(apiKeyData).returning();
    return created;
  }

  async revokeApiKey(id: string): Promise<void> {
    await db
      .update(apiKeys)
      .set({ status: 'revoked' })
      .where(eq(apiKeys.id, id));
  }

  async updateApiKeyLastUsed(id: string): Promise<void> {
    await db
      .update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, id));
  }

  async updateApiKeyGatewayAssignment(apiKeyId: string, gatewayIds: string[]): Promise<void> {
    await db
      .update(apiKeys)
      .set({ assignedGatewayIds: gatewayIds }) // Store array directly for jsonb column
      .where(eq(apiKeys.id, apiKeyId));
  }

  async getAssignedGatewaysForApiKey(apiKeyId: string): Promise<Gateway[]> {
    const [apiKey] = await db
      .select()
      .from(apiKeys)
      .where(and(eq(apiKeys.id, apiKeyId), eq(apiKeys.status, 'active')));
    
    if (!apiKey || !apiKey.assignedGatewayIds || !Array.isArray(apiKey.assignedGatewayIds) || apiKey.assignedGatewayIds.length === 0) {
      // If no specific gateways assigned, return all active gateways
      return await this.getActiveGateways();
    }

    const assignedIds = apiKey.assignedGatewayIds as string[];
    
    return await db
      .select()
      .from(gateways)
      .where(and(
        inArray(gateways.id, assignedIds),
        eq(gateways.status, 'active')
      ));
  }

  // Transaction operations
  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [created] = await db.insert(transactions).values(transaction).returning();
    return created;
  }

  async getTransaction(id: string): Promise<Transaction | undefined> {
    const [transaction] = await db.select().from(transactions).where(eq(transactions.id, id));
    return transaction;
  }

  async updateTransaction(id: string, updates: Partial<InsertTransaction>): Promise<Transaction> {
    const [updated] = await db
      .update(transactions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(transactions.id, id))
      .returning();
    return updated;
  }

  async getUserTransactions(userId: string, limit = 50): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.createdAt))
      .limit(limit);
  }

  async getAllTransactions(limit = 100): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .orderBy(desc(transactions.createdAt))
      .limit(limit);
  }

  async getTransactionsByStatus(status: string): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.status, status))
      .orderBy(desc(transactions.createdAt));
  }

  // Withdrawal operations
  async createWithdrawal(withdrawal: InsertWithdrawal): Promise<Withdrawal> {
    const [created] = await db.insert(withdrawals).values(withdrawal).returning();
    return created;
  }

  async getUserWithdrawals(userId: string): Promise<Withdrawal[]> {
    return await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.userId, userId))
      .orderBy(desc(withdrawals.requestedAt));
  }

  async getPendingWithdrawals(): Promise<Withdrawal[]> {
    return await db
      .select()
      .from(withdrawals)
      .where(eq(withdrawals.status, 'pending'))
      .orderBy(desc(withdrawals.requestedAt));
  }

  async updateWithdrawal(id: string, updates: Partial<Withdrawal>): Promise<Withdrawal> {
    const [updated] = await db
      .update(withdrawals)
      .set(updates)
      .where(eq(withdrawals.id, id))
      .returning();
    return updated;
  }

  // Settlement Details operations
  async createSettlementDetail(detail: InsertSettlementDetail): Promise<SettlementDetail> {
    const [created] = await db.insert(settlementDetails).values(detail).returning();
    return created;
  }

  async getUserSettlementDetails(userId: string): Promise<SettlementDetail[]> {
    return await db
      .select()
      .from(settlementDetails)
      .where(eq(settlementDetails.userId, userId))
      .orderBy(desc(settlementDetails.requestedAt));
  }

  async getApprovedSettlementDetails(userId: string): Promise<SettlementDetail[]> {
    return await db
      .select()
      .from(settlementDetails)
      .where(and(
        eq(settlementDetails.userId, userId),
        eq(settlementDetails.status, 'approved')
      ))
      .orderBy(desc(settlementDetails.approvedAt));
  }

  async getPendingSettlementDetails(): Promise<SettlementDetail[]> {
    return await db
      .select()
      .from(settlementDetails)
      .where(eq(settlementDetails.status, 'pending'))
      .orderBy(desc(settlementDetails.requestedAt));
  }

  async updateSettlementDetail(id: string, updates: Partial<SettlementDetail>): Promise<SettlementDetail> {
    const [updated] = await db
      .update(settlementDetails)
      .set(updates)
      .where(eq(settlementDetails.id, id))
      .returning();
    return updated;
  }

  async setDefaultSettlementDetail(userId: string, detailId: string): Promise<void> {
    // First, remove default from all other settlement details for this user
    await db
      .update(settlementDetails)
      .set({ isDefault: false })
      .where(eq(settlementDetails.userId, userId));

    // Then set the specified detail as default
    await db
      .update(settlementDetails)
      .set({ isDefault: true })
      .where(and(
        eq(settlementDetails.id, detailId),
        eq(settlementDetails.userId, userId),
        eq(settlementDetails.status, 'approved')
      ));
  }

  // API Logs
  async createApiLog(log: Omit<ApiLog, 'id' | 'createdAt'>): Promise<void> {
    await db.insert(apiLogs).values(log);
  }

  async getApiLogs(userId?: string, limit = 100): Promise<ApiLog[]> {
    const query = db.select().from(apiLogs);
    if (userId) {
      query.where(eq(apiLogs.userId, userId));
    }
    return await query.orderBy(desc(apiLogs.createdAt)).limit(limit);
  }

  // Commission Config
  async getCommissionConfig(userId: string, gatewayType?: string): Promise<CommissionConfig | undefined> {
    const conditions = [
      eq(commissionConfigs.userId, userId),
      eq(commissionConfigs.isActive, true),
    ];
    if (gatewayType) {
      conditions.push(eq(commissionConfigs.gatewayType, gatewayType));
    }
    
    const [config] = await db
      .select()
      .from(commissionConfigs)
      .where(and(...conditions))
      .orderBy(desc(commissionConfigs.effectiveDate))
      .limit(1);
    return config;
  }

  async createCommissionConfig(config: InsertCommissionConfig): Promise<CommissionConfig> {
    const [created] = await db.insert(commissionConfigs).values(config).returning();
    return created;
  }

  async updateCommissionConfig(id: string, updates: Partial<InsertCommissionConfig>): Promise<CommissionConfig> {
    const [updated] = await db
      .update(commissionConfigs)
      .set(updates)
      .where(eq(commissionConfigs.id, id))
      .returning();
    return updated;
  }

  // Analytics
  async getUserStats(userId: string): Promise<{
    totalTransactions: number;
    successfulTransactions: number;
    totalVolume: string;
    commissionEarned: string;
  }> {
    const [stats] = await db
      .select({
        totalTransactions: sql<number>`count(*)`,
        successfulTransactions: sql<number>`count(*) filter (where status = 'success')`,
        totalVolume: sql<string>`coalesce(sum(amount), 0)`,
        commissionEarned: sql<string>`coalesce(sum(commission), 0)`,
      })
      .from(transactions)
      .where(eq(transactions.userId, userId));

    return {
      totalTransactions: stats.totalTransactions || 0,
      successfulTransactions: stats.successfulTransactions || 0,
      totalVolume: stats.totalVolume || '0',
      commissionEarned: stats.commissionEarned || '0',
    };
  }

  async getSystemStats(): Promise<{
    totalUsers: number;
    activeGateways: number;
    totalGateways: number;
    pendingWithdrawals: number;
    todayTransactions: number;
    successRate: number;
  }> {
    const [userCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(users);

    const [gatewayStats] = await db
      .select({
        total: sql<number>`count(*)`,
        active: sql<number>`count(*) filter (where status = 'active')`,
      })
      .from(gateways);

    const [withdrawalCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(withdrawals)
      .where(eq(withdrawals.status, 'pending'));

    const [transactionStats] = await db
      .select({
        todayCount: sql<number>`count(*) filter (where date(created_at) = current_date)`,
        todaySuccess: sql<number>`count(*) filter (where date(created_at) = current_date and status = 'success')`,
      })
      .from(transactions);

    const successRate = transactionStats.todayCount > 0 
      ? (transactionStats.todaySuccess / transactionStats.todayCount) * 100 
      : 0;

    return {
      totalUsers: userCount.count || 0,
      activeGateways: gatewayStats.active || 0,
      totalGateways: gatewayStats.total || 0,
      pendingWithdrawals: withdrawalCount.count || 0,
      todayTransactions: transactionStats.todayCount || 0,
      successRate: Math.round(successRate * 10) / 10,
    };
  }

  // KYC operations
  async createKyc(userId: string, data: InsertKycApplication): Promise<KycApplication> {
    const [created] = await db
      .insert(kycApplications)
      .values({ ...data, userId })
      .returning();
    return created;
  }

  async getKycByUserId(userId: string): Promise<KycApplication | undefined> {
    const [kyc] = await db
      .select()
      .from(kycApplications)
      .where(eq(kycApplications.userId, userId));
    return kyc;
  }

  async listKyc(options: { status?: string; limit?: number } = {}): Promise<KycApplication[]> {
    const { status, limit = 50 } = options;
    
    const query = db.select().from(kycApplications);
    
    if (status) {
      query.where(eq(kycApplications.status, status));
    }
    
    return await query
      .orderBy(desc(kycApplications.createdAt))
      .limit(limit);
  }

  async reviewKyc(
    id: string, 
    updates: {
      status: 'approved' | 'rejected';
      rejectionReason?: string;
      allowedGatewayTypes?: string[];
    }, 
    adminId: string
  ): Promise<KycApplication> {
    const [updated] = await db
      .update(kycApplications)
      .set({
        status: updates.status,
        reviewerId: adminId,
        reviewedAt: new Date(),
        rejectionReason: updates.rejectionReason || null,
        allowedGatewayTypes: updates.allowedGatewayTypes || null,
        updatedAt: new Date(),
      })
      .where(eq(kycApplications.id, id))
      .returning();
    return updated;
  }

  async updateUserStatusAfterKycReview(userId: string, status: 'active' | 'pending'): Promise<void> {
    await db
      .update(users)
      .set({ 
        status,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }
}

export const storage = new DatabaseStorage();
