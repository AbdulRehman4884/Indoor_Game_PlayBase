import { pgTable, serial, text, integer, boolean, timestamp, pgEnum, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tournamentStatusEnum = pgEnum("tournament_status", [
  "draft", "registration_open", "in_progress", "completed", "cancelled"
]);
export const matchStatusEnum = pgEnum("match_status", [
  "scheduled", "in_progress", "completed", "bye"
]);

export const tournamentsTable = pgTable("tournaments", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  sport: text("sport").notNull(),
  city: text("city").notNull(),
  venueId: integer("venue_id"),
  venueName: text("venue_name"),
  organizerId: integer("organizer_id").notNull(),
  maxTeams: integer("max_teams").notNull().default(8),
  registeredTeams: integer("registered_teams").notNull().default(0),
  entryFee: real("entry_fee").notNull().default(0),
  prizePool: real("prize_pool").notNull().default(0),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  registrationDeadline: text("registration_deadline").notNull(),
  status: tournamentStatusEnum("status").notNull().default("draft"),
  rules: text("rules"),
  /** tournament | league — same table, different UX / filters */
  competitionKind: text("competition_kind").notNull().default("tournament"),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const tournamentTeamsTable = pgTable("tournament_teams", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull(),
  teamName: text("team_name").notNull(),
  captainId: integer("captain_id").notNull(),
  captainName: text("captain_name").notNull(),
  clubId: integer("club_id"),
  wins: integer("wins").notNull().default(0),
  losses: integer("losses").notNull().default(0),
  points: integer("points").notNull().default(0),
  registeredAt: timestamp("registered_at").notNull().defaultNow(),
});

export const tournamentMatchesTable = pgTable("tournament_matches", {
  id: serial("id").primaryKey(),
  tournamentId: integer("tournament_id").notNull(),
  round: integer("round").notNull(),
  matchNumber: integer("match_number").notNull(),
  team1Id: integer("team1_id"),
  team1Name: text("team1_name"),
  team2Id: integer("team2_id"),
  team2Name: text("team2_name"),
  winnerId: integer("winner_id"),
  winnerName: text("winner_name"),
  team1Score: integer("team1_score"),
  team2Score: integer("team2_score"),
  scheduledDate: text("scheduled_date"),
  scheduledTime: text("scheduled_time"),
  venueId: integer("venue_id"),
  venueName: text("venue_name"),
  status: matchStatusEnum("status").notNull().default("scheduled"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const insertTournamentSchema = createInsertSchema(tournamentsTable).omit({
  id: true, registeredTeams: true, createdAt: true, updatedAt: true,
});
export const insertTournamentTeamSchema = createInsertSchema(tournamentTeamsTable).omit({
  id: true, wins: true, losses: true, points: true, registeredAt: true,
});
export const insertMatchSchema = createInsertSchema(tournamentMatchesTable).omit({
  id: true, createdAt: true, updatedAt: true,
});

export type Tournament = typeof tournamentsTable.$inferSelect;
export type TournamentTeam = typeof tournamentTeamsTable.$inferSelect;
export type TournamentMatch = typeof tournamentMatchesTable.$inferSelect;
