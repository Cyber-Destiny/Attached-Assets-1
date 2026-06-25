import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { affiliatesTable } from "./affiliates";

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  affiliateId: integer("affiliate_id").notNull().references(() => affiliatesTable.id),
  type: text("type").notNull(),
  message: text("message").notNull(),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Notification = typeof notificationsTable.$inferSelect;
