import { pgTable, serial, text, integer, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const memberRoleEnum = pgEnum("member_role", ["owner", "manager", "member"]);
export const eventTypeEnum = pgEnum("event_type", ["practice", "match", "tournament", "other"]);

export const clubsTable = pgTable("clubs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  sport: text("sport").notNull(),
  city: text("city").notNull(),
  logoUrl: text("logo_url"),
  inviteCode: text("invite_code").notNull().unique(),
  ownerId: integer("owner_id").notNull(),
  memberCount: integer("member_count").notNull().default(1),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const clubMembersTable = pgTable("club_members", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id").notNull(),
  userId: integer("user_id").notNull(),
  role: memberRoleEnum("role").notNull().default("member"),
  joinedAt: timestamp("joined_at").notNull().defaultNow(),
});

export const clubEventsTable = pgTable("club_events", {
  id: serial("id").primaryKey(),
  clubId: integer("club_id").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  eventType: eventTypeEnum("event_type").notNull().default("practice"),
  eventDate: text("event_date").notNull(),
  startTime: text("start_time").notNull(),
  endTime: text("end_time").notNull(),
  venueId: integer("venue_id"),
  venueName: text("venue_name"),
  createdBy: integer("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertClubSchema = createInsertSchema(clubsTable).omit({
  id: true, memberCount: true, createdAt: true, updatedAt: true,
});
export const insertClubMemberSchema = createInsertSchema(clubMembersTable).omit({ id: true, joinedAt: true });
export const insertClubEventSchema = createInsertSchema(clubEventsTable).omit({ id: true, createdAt: true });

export type Club = typeof clubsTable.$inferSelect;
export type ClubMember = typeof clubMembersTable.$inferSelect;
export type ClubEvent = typeof clubEventsTable.$inferSelect;
