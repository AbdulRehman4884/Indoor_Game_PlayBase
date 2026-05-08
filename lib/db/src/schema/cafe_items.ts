import { pgTable, serial, text, real, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const cafeItemsTable = pgTable("cafe_items", {
  id: serial("id").primaryKey(),
  venueId: integer("venue_id").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  price: real("price").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertCafeItemSchema = createInsertSchema(cafeItemsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertCafeItem = z.infer<typeof insertCafeItemSchema>;
export type CafeItem = typeof cafeItemsTable.$inferSelect;
