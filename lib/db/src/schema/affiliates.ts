import { pgTable, text, serial, integer, numeric, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const affiliateStatusEnum = pgEnum("affiliate_status", ["active", "suspended", "pending"]);
export const affiliateRoleEnum = pgEnum("affiliate_role", ["affiliate", "admin"]);

export const affiliatesTable = pgTable("affiliates", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  username: text("username").notNull().unique(),
  referralCode: text("referral_code").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 }).notNull().default("20"),
  status: affiliateStatusEnum("status").notNull().default("active"),
  role: affiliateRoleEnum("role").notNull().default("affiliate"),
  emailVerified: boolean("email_verified").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertAffiliateSchema = createInsertSchema(affiliatesTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertAffiliate = z.infer<typeof insertAffiliateSchema>;
export type Affiliate = typeof affiliatesTable.$inferSelect;
