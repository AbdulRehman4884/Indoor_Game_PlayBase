import { pgTable, serial, integer, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const cafePurchasesTable = pgTable("cafe_purchases", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull(),
  title: text("title").notNull(),
  vendor: text("vendor"),
  amount: real("amount").notNull(),
  purchasedAt: timestamp("purchased_at").notNull().defaultNow(),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCafePurchaseSchema = createInsertSchema(cafePurchasesTable).omit({
  id: true,
  createdAt: true,
});

export type InsertCafePurchase = z.infer<typeof insertCafePurchaseSchema>;
export type CafePurchase = typeof cafePurchasesTable.$inferSelect;

