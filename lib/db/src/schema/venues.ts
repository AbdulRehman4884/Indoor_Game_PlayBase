import { pgTable, serial, text, real, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/** Per-court / per-area config: e.g. "Court A" cricket, "Court B" padel + badminton, optional hourly rate */
export type VenueCourtConfig = {
  name: string;
  sports: string[];
  pricePerHour: number | null;
};

export const venuesTable = pgTable("venues", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  city: text("city").notNull(),
  address: text("address").notNull(),
  sports: text("sports").array().notNull().default([]),
  amenities: text("amenities").array().notNull().default([]),
  pricePerHour: real("price_per_hour").notNull(),
  imageUrl: text("image_url"),
  images: text("images").array().notNull().default([]),
  courts: jsonb("courts").$type<VenueCourtConfig[]>().notNull().default([]),
  rating: real("rating"),
  reviewCount: integer("review_count").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  ownerId: integer("owner_id"),
  ownerSharePercentage: real("owner_share_percentage").notNull().default(70),
  openTime: text("open_time").notNull().default("06:00"),
  closeTime: text("close_time").notNull().default("22:00"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertVenueSchema = createInsertSchema(venuesTable).omit({
  id: true,
  rating: true,
  reviewCount: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertVenue = z.infer<typeof insertVenueSchema>;
export type Venue = typeof venuesTable.$inferSelect;
