import { pgTable, serial, integer, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/**
 * Cafe purchase commission ledger (ledger mode).
 * Written at purchase time using the venue's `ownerSharePercentage` snapshot.
 */
export const cafeCommissionsTable = pgTable("cafe_commissions", {
  id: serial("id").primaryKey(),
  cafePurchaseId: integer("cafe_purchase_id").notNull(),
  venueId: integer("venue_id").notNull(),
  ownerSharePercentageAtPurchase: real("owner_share_percentage_at_purchase").notNull(),
  commissionAmount: real("commission_amount").notNull(),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertCafeCommissionSchema = createInsertSchema(cafeCommissionsTable).omit({
  id: true,
  createdAt: true,
});

export type InsertCafeCommission = z.infer<typeof insertCafeCommissionSchema>;
export type CafeCommission = typeof cafeCommissionsTable.$inferSelect;

