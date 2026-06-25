import { pgTable, serial, integer, numeric, date, timestamp } from "drizzle-orm/pg-core";
import { affiliatesTable } from "./affiliates";

export const dailyStatsTable = pgTable("daily_stats", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliatesTable.id),
  date: date("date").notNull(),
  clicks: integer("clicks").notNull().default(0),
  signups: integer("signups").notNull().default(0),
  deposits: integer("deposits").notNull().default(0),
  wagerVolume: numeric("wager_volume", { precision: 18, scale: 2 }).notNull().default("0"),
  revenue: numeric("revenue", { precision: 18, scale: 2 }).notNull().default("0"),
  commissions: numeric("commissions", { precision: 18, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type DailyStat = typeof dailyStatsTable.$inferSelect;
