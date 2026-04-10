import {
  pgTable,
  serial,
  integer,
  text,
  real,
  timestamp,
  pgEnum,
} from "drizzle-orm/pg-core";
import { bookingsTable } from "./bookings";

export const splitShareStatusEnum = pgEnum("split_share_status", ["pending", "paid"]);

export const bookingPaymentSplitsTable = pgTable("booking_payment_splits", {
  id: serial("id").primaryKey(),
  bookingId: integer("booking_id")
    .notNull()
    .references(() => bookingsTable.id, { onDelete: "cascade" }),
  shareIndex: integer("share_index").notNull(),
  amount: real("amount").notNull(),
  status: splitShareStatusEnum("status").notNull().default("pending"),
  inviteToken: text("invite_token").notNull().unique(),
  paymentId: text("payment_id"),
  /** jazzcash | easypaisa | card | bank_transfer — for UI / future gateway wiring */
  localGateway: text("local_gateway"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type BookingPaymentSplit = typeof bookingPaymentSplitsTable.$inferSelect;
