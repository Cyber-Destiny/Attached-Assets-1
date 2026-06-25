import { pgTable, serial, integer, numeric, text, timestamp } from "drizzle-orm/pg-core";
import { affiliatesTable } from "./affiliates";

export const wagerTransactionsTable = pgTable("wager_transactions", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliatesTable.id),
  username: text("username").notNull(),
  wagerAmount: numeric("wager_amount", { precision: 18, scale: 2 }).notNull(),
  platformFeePercent: numeric("platform_fee_percent", { precision: 5, scale: 2 }).notNull(),
  platformRevenue: numeric("platform_revenue", { precision: 18, scale: 2 }).notNull(),
  commissionPercent: numeric("commission_percent", { precision: 5, scale: 2 }).notNull(),
  commissionEarned: numeric("commission_earned", { precision: 18, scale: 2 }).notNull(),
  gameRef: text("game_ref"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type WagerTransaction = typeof wagerTransactionsTable.$inferSelect;
