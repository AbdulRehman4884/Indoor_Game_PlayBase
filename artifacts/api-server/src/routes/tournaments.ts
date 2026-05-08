import { Router } from "express";
import { db } from "@workspace/db";
import { tournamentsTable, tournamentTeamsTable, tournamentMatchesTable, usersTable } from "@workspace/db/schema";
import { eq, and, sql, desc } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth.js";
import { assertJsonBody } from "../lib/json-body.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { sport, city, status, page = "1" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = 12;
    const offset = (pageNum - 1) * limitNum;

    let all = await db.select().from(tournamentsTable)
      .where(eq(tournamentsTable.isPublic, true)).orderBy(desc(tournamentsTable.createdAt));

    if (sport) all = all.filter(t => t.sport.toLowerCase().includes(sport.toLowerCase()));
    if (city) all = all.filter(t => t.city.toLowerCase().includes(city.toLowerCase()));
    if (status) all = all.filter(t => t.status === status);
    const { kind } = req.query as Record<string, string>;
    if (kind === "league" || kind === "tournament") {
      all = all.filter((t) => (t.competitionKind || "tournament") === kind);
    }

    const total = all.length;
    const tournaments = all.slice(offset, offset + limitNum);
    res.json({ tournaments, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error(err, "List tournaments error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const {
      name,
      description,
      sport,
      city,
      venueId,
      venueName,
      maxTeams,
      entryFee,
      prizePool,
      startDate,
      endDate,
      registrationDeadline,
      rules,
      isPublic,
      competitionKind,
    } = body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof sport !== "string" ||
      !sport.trim() ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof startDate !== "string" ||
      typeof endDate !== "string" ||
      typeof registrationDeadline !== "string"
    ) {
      res.status(400).json({ error: "Validation error", message: "Required fields missing" });
      return;
    }

    const kind = competitionKind === "league" ? "league" : "tournament";

    const [tournament] = await db.insert(tournamentsTable).values({
      name: name.trim(),
      description: typeof description === "string" ? description : null,
      sport: sport.trim(),
      city: city.trim(),
      venueId: typeof venueId === "number" ? venueId : null,
      venueName: typeof venueName === "string" ? venueName : null,
      organizerId: req.user!.userId,
      maxTeams: typeof maxTeams === "number" ? maxTeams : 8,
      entryFee: typeof entryFee === "number" ? entryFee : 0,
      prizePool: typeof prizePool === "number" ? prizePool : 0,
      startDate,
      endDate,
      registrationDeadline,
      rules: typeof rules === "string" ? rules : null,
      isPublic: isPublic !== false,
      competitionKind: kind,
      status: "registration_open",
    }).returning();

    res.status(201).json(tournament);
  } catch (err) {
    req.log.error(err, "Create tournament error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:tournamentId", async (req: AuthRequest, res) => {
  try {
    const tid = parseInt(String(req.params.tournamentId), 10);
    const [tournament] = await db.select().from(tournamentsTable).where(eq(tournamentsTable.id, tid)).limit(1);
    if (!tournament) { res.status(404).json({ error: "Not found" }); return; }

    const teams = await db.select().from(tournamentTeamsTable).where(eq(tournamentTeamsTable.tournamentId, tid));
    const matches = await db.select().from(tournamentMatchesTable)
      .where(eq(tournamentMatchesTable.tournamentId, tid)).orderBy(tournamentMatchesTable.round, tournamentMatchesTable.matchNumber);

    let isRegistered = false;
    const authHeader = (req as any).headers?.authorization;
    if (authHeader?.startsWith("Bearer ")) {
      try {
        const { verifyToken } = await import("../lib/auth.js");
        const payload = verifyToken(authHeader.slice(7));
        isRegistered = teams.some(t => t.captainId === payload.userId);
      } catch { /* not auth'd */ }
    }

    res.json({ tournament, teams, matches, isRegistered });
  } catch (err) {
    req.log.error(err, "Get tournament error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:tournamentId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const tid = parseInt(String(req.params.tournamentId), 10);
    const body = assertJsonBody(req, res);
    if (!body) return;
    const { status } = body;

    const [tournament] = await db.select().from(tournamentsTable).where(eq(tournamentsTable.id, tid)).limit(1);
    if (!tournament) { res.status(404).json({ error: "Not found" }); return; }
    if (tournament.organizerId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const [updated] = await db.update(tournamentsTable)
      .set({ status: status as typeof tournament.status, updatedAt: new Date() })
      .where(eq(tournamentsTable.id, tid)).returning();

    res.json(updated);
  } catch (err) {
    req.log.error(err, "Update tournament status error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:tournamentId/register", requireAuth, async (req: AuthRequest, res) => {
  try {
    const tid = parseInt(String(req.params.tournamentId), 10);
    const body = assertJsonBody(req, res);
    if (!body) return;
    const teamName = typeof body.teamName === "string" ? body.teamName.trim() : "";
    const clubId = typeof body.clubId === "number" ? body.clubId : null;
    if (!teamName) {
      res.status(400).json({ error: "Validation error", message: "teamName is required" });
      return;
    }

    const [tournament] = await db.select().from(tournamentsTable).where(eq(tournamentsTable.id, tid)).limit(1);
    if (!tournament) { res.status(404).json({ error: "Not found" }); return; }
    if (tournament.registeredTeams >= tournament.maxTeams) {
      res.status(400).json({ error: "Full", message: "Tournament is full" }); return;
    }

    const existing = await db.select().from(tournamentTeamsTable)
      .where(and(eq(tournamentTeamsTable.tournamentId, tid), eq(tournamentTeamsTable.captainId, req.user!.userId)));
    if (existing.length > 0) {
      res.status(400).json({ error: "Already registered" }); return;
    }

    const [user] = await db.select({ name: usersTable.name }).from(usersTable)
      .where(eq(usersTable.id, req.user!.userId)).limit(1);

    const [team] = await db.insert(tournamentTeamsTable).values({
      tournamentId: tid,
      teamName,
      captainId: req.user!.userId,
      captainName: user?.name || "Unknown",
      clubId,
    }).returning();

    await db.update(tournamentsTable)
      .set({ registeredTeams: tournament.registeredTeams + 1, updatedAt: new Date() })
      .where(eq(tournamentsTable.id, tid));

    res.status(201).json(team);
  } catch (err) {
    req.log.error(err, "Register team error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:tournamentId/bracket", requireAuth, async (req: AuthRequest, res) => {
  try {
    const tid = parseInt(String(req.params.tournamentId), 10);
    const [tournament] = await db.select().from(tournamentsTable).where(eq(tournamentsTable.id, tid)).limit(1);
    if (!tournament) { res.status(404).json({ error: "Not found" }); return; }
    if (tournament.organizerId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const teams = await db.select().from(tournamentTeamsTable).where(eq(tournamentTeamsTable.tournamentId, tid));
    if (teams.length < 2) {
      res.status(400).json({ error: "Need at least 2 teams" }); return;
    }

    // Delete old matches
    await db.delete(tournamentMatchesTable).where(eq(tournamentMatchesTable.tournamentId, tid));

    // Shuffle teams for seeding
    const shuffled = [...teams].sort(() => Math.random() - 0.5);

    // Generate single-elimination bracket
    const matches = [];
    let round = 1;
    let roundTeams = shuffled;

    while (roundTeams.length > 1) {
      const roundMatches = [];
      const nextRoundTeams: any[] = [];

      for (let i = 0; i < roundTeams.length; i += 2) {
        const team1 = roundTeams[i];
        const team2 = roundTeams[i + 1];

        if (!team2) {
          // Bye
          const [match] = await db.insert(tournamentMatchesTable).values({
            tournamentId: tid, round, matchNumber: Math.floor(i / 2) + 1,
            team1Id: team1.id, team1Name: team1.teamName,
            status: "bye", winnerId: team1.id, winnerName: team1.teamName,
          }).returning();
          roundMatches.push(match);
          nextRoundTeams.push(team1);
        } else {
          const [match] = await db.insert(tournamentMatchesTable).values({
            tournamentId: tid, round, matchNumber: Math.floor(i / 2) + 1,
            team1Id: team1.id, team1Name: team1.teamName,
            team2Id: team2.id, team2Name: team2.teamName,
            status: "scheduled",
          }).returning();
          roundMatches.push(match);
          nextRoundTeams.push(null); // TBD winner
        }
      }

      matches.push(...roundMatches);
      roundTeams = nextRoundTeams.filter(Boolean);
      round++;
    }

    res.json(matches);
  } catch (err) {
    req.log.error(err, "Generate bracket error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:tournamentId/matches/:matchId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const tid = parseInt(String(req.params.tournamentId), 10);
    const mid = parseInt(String(req.params.matchId), 10);

    const [tournament] = await db.select().from(tournamentsTable).where(eq(tournamentsTable.id, tid)).limit(1);
    if (!tournament) { res.status(404).json({ error: "Not found" }); return; }
    if (tournament.organizerId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const b = assertJsonBody(req, res);
    if (!b) return;
    const {
      team1Score,
      team2Score,
      winnerId,
      winnerName,
      status,
      scheduledDate,
      scheduledTime,
    } = b;

    const [updated] = await db.update(tournamentMatchesTable)
      .set({
        team1Score: team1Score as number | null | undefined,
        team2Score: team2Score as number | null | undefined,
        winnerId: winnerId as number | null | undefined,
        winnerName: winnerName as string | null | undefined,
        status: status as (typeof tournamentMatchesTable.$inferSelect)["status"],
        scheduledDate: scheduledDate as string | null | undefined,
        scheduledTime: scheduledTime as string | null | undefined,
        updatedAt: new Date(),
      })
      .where(and(eq(tournamentMatchesTable.id, mid), eq(tournamentMatchesTable.tournamentId, tid)))
      .returning();

    // Update team wins/losses
    if (status === "completed" && winnerId) {
      const [match] = await db.select().from(tournamentMatchesTable).where(eq(tournamentMatchesTable.id, mid)).limit(1);
      if (match?.team1Id && match?.team2Id) {
        const loserId = winnerId === match.team1Id ? match.team2Id : match.team1Id;
        await db.execute(sql`UPDATE tournament_teams SET wins = wins + 1, points = points + 3 WHERE id = ${winnerId}`);
        await db.execute(sql`UPDATE tournament_teams SET losses = losses + 1 WHERE id = ${loserId}`);
      }
    }

    res.json(updated);
  } catch (err) {
    req.log.error(err, "Update match result error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
