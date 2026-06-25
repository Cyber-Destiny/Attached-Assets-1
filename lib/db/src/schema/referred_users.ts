import { pgTable, text, serial, integer, numeric, boolean, timestamp } from "drizzle-orm/pg-core";
import { affiliatesTable } from "./affiliates";

export const referredUsersTable = pgTable("referred_users", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliatesTable.id),
  username: text("username").notNull(),
  joinDate: timestamp("join_date").notNull().defaultNow(),
  hasDeposited: boolean("has_deposited").notNull().default(false),
  totalWagered: numeric("total_wagered", { precision: 18, scale: 2 }).notNull().default("0"),
  revenueGenerated: numeric("revenue_generated", { precision: 18, scale: 2 }).notNull().default("0"),
  commissionGenerated: numeric("commission_generated", { precision: 18, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type ReferredUser = typeof referredUsersTable.$inferSelect;
