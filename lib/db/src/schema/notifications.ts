import { pgTable, serial, integer, text, boolean, timestamp } from "drizzle-orm/pg-core";

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  read: boolean("read").notNull().default(false),
  type: text("type").notNull().default("info"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type NotificationRow = typeof notificationsTable.$inferSelect;
