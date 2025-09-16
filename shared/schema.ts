import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  decimal,
  integer,
  boolean,
  uuid,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  username: varchar("username").unique(), // for demo login
  mobile: varchar("mobile").unique(), // for mobile-based authentication
  passwordHash: text("password_hash"), // for demo login
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  walletBalance: decimal("wallet_balance", { precision: 15, scale: 2 }).default('0.00'),
  role: varchar("role").default('user'), // 'user' or 'admin'
  status: varchar("status").default('active'), // 'active', 'suspended', 'pending'
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Gateways table
export const gateways = pgTable("gateways", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  name: varchar("name").notNull(),
  type: varchar("type").notNull(), // 'payu', 'cashfree', 'axis'
  companyName: varchar("company_name").notNull(),
  apiUrl: text("api_url").notNull(),
  credentials: jsonb("credentials").notNull(), // encrypted credentials
  status: varchar("status").default('active'), // 'active', 'inactive', 'maintenance'
  priority: integer("priority").default(1),
  isTestMode: boolean("is_test_mode").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// API Keys table
export const apiKeys = pgTable("api_keys", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  name: varchar("name").notNull(),
  keyHash: text("key_hash").notNull(), // hashed API key
  keyPrefix: varchar("key_prefix").notNull(), // first 8 chars for display
  environment: varchar("environment").notNull(), // 'production', 'sandbox'
  status: varchar("status").default('active'), // 'active', 'revoked'
  assignedGatewayIds: jsonb("assigned_gateway_ids"), // array of gateway IDs assigned to this API key
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Transactions table
export const transactions = pgTable("transactions", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  gatewayId: uuid("gateway_id"),
  externalId: varchar("external_id"), // from client
  gatewayTransactionId: varchar("gateway_transaction_id"), // from gateway
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  currency: varchar("currency").default('INR'),
  commission: decimal("commission", { precision: 15, scale: 2 }).default('0.00'),
  commissionRate: decimal("commission_rate", { precision: 5, scale: 4 }).default('0.0000'),
  status: varchar("status").notNull(), // 'pending', 'success', 'failed', 'cancelled'
  gatewayStatus: varchar("gateway_status"), // raw status from gateway
  gatewayResponse: jsonb("gateway_response"), // full response from gateway
  clientResponse: jsonb("client_response"), // masked response sent to client
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Withdrawals table
export const withdrawals = pgTable("withdrawals", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  amount: decimal("amount", { precision: 15, scale: 2 }).notNull(),
  bankDetails: jsonb("bank_details").notNull(),
  status: varchar("status").default('pending'), // 'pending', 'approved', 'rejected', 'completed'
  approvedBy: varchar("approved_by"),
  rejectionReason: text("rejection_reason"),
  requestedAt: timestamp("requested_at").defaultNow(),
  approvedAt: timestamp("approved_at"),
  completedAt: timestamp("completed_at"),
});

// API Logs table
export const apiLogs = pgTable("api_logs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  apiKeyId: uuid("api_key_id"),
  endpoint: varchar("endpoint").notNull(),
  method: varchar("method").notNull(),
  requestPayload: jsonb("request_payload"),
  responsePayload: jsonb("response_payload"),
  statusCode: integer("status_code"),
  responseTime: integer("response_time"), // in milliseconds
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Settlement Details table
export const settlementDetails = pgTable("settlement_details", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull(),
  type: varchar("type").notNull(), // 'bank', 'upi'
  accountName: varchar("account_name").notNull(),
  accountNumber: varchar("account_number"), // for bank accounts
  ifscCode: varchar("ifsc_code"), // for bank accounts
  bankName: varchar("bank_name"), // for bank accounts
  upiId: varchar("upi_id"), // for UPI accounts
  status: varchar("status").default('pending'), // 'pending', 'approved', 'rejected'
  approvedBy: varchar("approved_by"),
  rejectionReason: text("rejection_reason"),
  isDefault: boolean("is_default").default(false),
  requestedAt: timestamp("requested_at").defaultNow(),
  approvedAt: timestamp("approved_at"),
});

// Commission Config table
export const commissionConfigs = pgTable("commission_configs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  gatewayType: varchar("gateway_type"), // null for default
  percentage: decimal("percentage", { precision: 5, scale: 4 }).default('0.0000'),
  flatFee: decimal("flat_fee", { precision: 10, scale: 2 }).default('0.00'),
  minAmount: decimal("min_amount", { precision: 15, scale: 2 }),
  maxAmount: decimal("max_amount", { precision: 15, scale: 2 }),
  isActive: boolean("is_active").default(true),
  effectiveDate: timestamp("effective_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
});

// KYC Applications table
export const kycApplications = pgTable("kyc_applications", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique(), // one KYC per user
  
  // Business Information
  businessType: varchar("business_type").notNull(), // 'individual', 'sole_prop', 'pvt_ltd', 'llp'
  businessName: varchar("business_name"),
  legalName: varchar("legal_name").notNull(),
  pan: varchar("pan").notNull(),
  gstin: varchar("gstin"), // optional for some business types
  udyamNo: varchar("udyam_no"), // MSME registration
  cin: varchar("cin"), // for companies
  aadhaar: varchar("aadhaar"), // required for individuals/sole prop
  website: varchar("website"),
  businessCategory: varchar("business_category").notNull(), // MCC code
  businessDescription: text("business_description"),
  
  // Business Metrics for Gateway Compliance
  expectedMonthlyVolume: decimal("expected_monthly_volume", { precision: 15, scale: 2 }),
  averageTicketSize: decimal("average_ticket_size", { precision: 15, scale: 2 }),
  refundPolicy: varchar("refund_policy"),
  privacyPolicy: varchar("privacy_policy"),
  termsConditions: varchar("terms_conditions"),
  
  // Address Information
  address: jsonb("address").notNull(), // {line1, line2, city, state, pincode, country}
  
  // Contact Information
  contactEmail: varchar("contact_email").notNull(),
  contactPhone: varchar("contact_phone").notNull(),
  
  // Signatory Information (for business accounts)
  signatory: jsonb("signatory").notNull(), // {name, dob, pan, aadhaar?, designation}
  
  // Bank Account Information
  bankDetails: jsonb("bank_details").notNull(), // {accountHolder, accountNumberEncrypted, accountLast4, ifsc, bankName, accountType}
  
  // Document References
  documents: jsonb("documents").notNull(), // {pan: fileRef, aadhaar?: fileRef, gst?: fileRef, addressProof: fileRef, bankProof: fileRef, incorporation?: fileRef, websiteScreenshots?: fileRef}
  
  // Application Status
  status: varchar("status").default('pending'), // 'pending', 'approved', 'rejected'
  reviewerId: varchar("reviewer_id"), // admin who reviewed
  reviewedAt: timestamp("reviewed_at"),
  rejectionReason: text("rejection_reason"),
  
  // Gateway Access (updated after approval)
  allowedGatewayTypes: jsonb("allowed_gateway_types"), // array of enabled gateway types ['payu', 'cashfree', 'axis']
  
  // Timestamps
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many, one }) => ({
  apiKeys: many(apiKeys),
  transactions: many(transactions),
  withdrawals: many(withdrawals),
  settlementDetails: many(settlementDetails),
  commissionConfigs: many(commissionConfigs),
  kycApplication: one(kycApplications),
}));

export const gatewaysRelations = relations(gateways, ({ many }) => ({
  transactions: many(transactions),
}));

export const apiKeysRelations = relations(apiKeys, ({ one, many }) => ({
  user: one(users, {
    fields: [apiKeys.userId],
    references: [users.id],
  }),
  logs: many(apiLogs),
}));

export const transactionsRelations = relations(transactions, ({ one }) => ({
  user: one(users, {
    fields: [transactions.userId],
    references: [users.id],
  }),
  gateway: one(gateways, {
    fields: [transactions.gatewayId],
    references: [gateways.id],
  }),
}));

export const withdrawalsRelations = relations(withdrawals, ({ one }) => ({
  user: one(users, {
    fields: [withdrawals.userId],
    references: [users.id],
  }),
}));

export const apiLogsRelations = relations(apiLogs, ({ one }) => ({
  user: one(users, {
    fields: [apiLogs.userId],
    references: [users.id],
  }),
  apiKey: one(apiKeys, {
    fields: [apiLogs.apiKeyId],
    references: [apiKeys.id],
  }),
}));

export const settlementDetailsRelations = relations(settlementDetails, ({ one }) => ({
  user: one(users, {
    fields: [settlementDetails.userId],
    references: [users.id],
  }),
}));

export const commissionConfigsRelations = relations(commissionConfigs, ({ one }) => ({
  user: one(users, {
    fields: [commissionConfigs.userId],
    references: [users.id],
  }),
}));

export const kycApplicationsRelations = relations(kycApplications, ({ one }) => ({
  user: one(users, {
    fields: [kycApplications.userId],
    references: [users.id],
  }),
  reviewer: one(users, {
    fields: [kycApplications.reviewerId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertGatewaySchema = createInsertSchema(gateways).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertApiKeySchema = createInsertSchema(apiKeys).omit({
  id: true,
  keyHash: true,
  keyPrefix: true,
  lastUsedAt: true,
  createdAt: true,
});

export const insertTransactionSchema = createInsertSchema(transactions).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertWithdrawalSchema = createInsertSchema(withdrawals).omit({
  id: true,
  approvedBy: true,
  rejectionReason: true,
  requestedAt: true,
  approvedAt: true,
  completedAt: true,
});

export const insertSettlementDetailSchema = createInsertSchema(settlementDetails).omit({
  id: true,
  approvedBy: true,
  rejectionReason: true,
  requestedAt: true,
  approvedAt: true,
});

export const insertCommissionConfigSchema = createInsertSchema(commissionConfigs).omit({
  id: true,
  createdAt: true,
});

export const insertKycApplicationSchema = createInsertSchema(kycApplications).omit({
  id: true,
  userId: true,
  reviewerId: true,
  reviewedAt: true,
  rejectionReason: true,
  allowedGatewayTypes: true,
  createdAt: true,
  updatedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type UpsertUser = typeof users.$inferInsert;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Gateway = typeof gateways.$inferSelect;
export type InsertGateway = z.infer<typeof insertGatewaySchema>;

export type ApiKey = typeof apiKeys.$inferSelect;
export type InsertApiKey = z.infer<typeof insertApiKeySchema>;

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

export type Withdrawal = typeof withdrawals.$inferSelect;
export type InsertWithdrawal = z.infer<typeof insertWithdrawalSchema>;

export type ApiLog = typeof apiLogs.$inferSelect;

export type SettlementDetail = typeof settlementDetails.$inferSelect;
export type InsertSettlementDetail = z.infer<typeof insertSettlementDetailSchema>;

export type CommissionConfig = typeof commissionConfigs.$inferSelect;
export type InsertCommissionConfig = z.infer<typeof insertCommissionConfigSchema>;

export type KycApplication = typeof kycApplications.$inferSelect;
export type InsertKycApplication = z.infer<typeof insertKycApplicationSchema>;
