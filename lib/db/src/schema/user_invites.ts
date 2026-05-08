import { pgTable, serial, text, timestamp, pgEnum, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const inviteRoleEnum = pgEnum("invite_role", ["cafe_owner"]);
export const inviteStatusEnum = pgEnum("invite_status", ["pending", "accepted", "revoked", "expired"]);

export const userInvitesTable = pgTable("user_invites", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  role: inviteRoleEnum("role").notNull(),
  venueId: integer("venue_id").notNull(),
  token: text("token").notNull().unique(),
  status: inviteStatusEnum("status").notNull().default("pending"),
  invitedBy: integer("invited_by").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertUserInviteSchema = createInsertSchema(userInvitesTable).omit({
  id: true,
  status: true,
  acceptedAt: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertUserInvite = z.infer<typeof insertUserInviteSchema>;
export type UserInvite = typeof userInvitesTable.$inferSelect;

