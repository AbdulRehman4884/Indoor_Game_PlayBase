import { pgTable, serial, integer, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { venuesTable } from "./venues";

export const venueReviewsTable = pgTable(
  "venue_reviews",
  {
    id: serial("id").primaryKey(),
    venueId: integer("venue_id")
      .notNull()
      .references(() => venuesTable.id, { onDelete: "cascade" }),
    userId: integer("user_id").notNull(),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => ({
    venueUserUnq: uniqueIndex("venue_reviews_venue_user_unq").on(t.venueId, t.userId),
  }),
);

export type VenueReview = typeof venueReviewsTable.$inferSelect;
