import { pgTable, serial, text, integer, timestamp, pgEnum, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const messageTypeEnum = pgEnum("message_type", ["announcement", "chat"]);

export const communityMessagesTable = pgTable("community_messages", {
  id: serial("id").primaryKey(),
  type: messageTypeEnum("type").notNull().default("chat"),
  content: text("content").notNull(),
  authorId: integer("author_id").notNull(),
  authorName: text("author_name").notNull(),
  authorRole: text("author_role").notNull().default("player"),
  isPinned: boolean("is_pinned").notNull().default(false),
  clubId: integer("club_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertMessageSchema = createInsertSchema(communityMessagesTable).omit({
  id: true, isPinned: true, createdAt: true, updatedAt: true,
});

export type CommunityMessage = typeof communityMessagesTable.$inferSelect;
