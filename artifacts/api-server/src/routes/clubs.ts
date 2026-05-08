import { Router } from "express";
import { db } from "@workspace/db";
import { clubsTable, clubMembersTable, clubEventsTable, usersTable } from "@workspace/db/schema";
import { eq, and, ilike, desc, or, sql, inArray } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth.js";
import { assertJsonBody } from "../lib/json-body.js";
import crypto from "crypto";

const router = Router();

type ClubEventType = "practice" | "match" | "tournament" | "other";

function normalizeClubEventType(v: unknown): ClubEventType {
  const s = typeof v === "string" ? v : "";
  if (s === "practice" || s === "match" || s === "tournament" || s === "other") return s;
  return "practice";
}

router.get("/", async (req, res) => {
  try {
    const { sport, city, search, page = "1" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = 12;
    const offset = (pageNum - 1) * limitNum;

    let all = await db.select().from(clubsTable).where(eq(clubsTable.isPublic, true)).orderBy(desc(clubsTable.createdAt));

    if (sport) all = all.filter(c => c.sport.toLowerCase().includes(sport.toLowerCase()));
    if (city) all = all.filter(c => c.city.toLowerCase().includes(city.toLowerCase()));
    if (search) all = all.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));

    const total = all.length;
    const clubs = all.slice(offset, offset + limitNum);

    res.json({ clubs, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error(err, "List clubs error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/my", requireAuth, async (req: AuthRequest, res) => {
  try {
    const memberships = await db.select().from(clubMembersTable)
      .where(eq(clubMembersTable.userId, req.user!.userId));

    const clubIds = memberships.map(m => m.clubId);
    if (clubIds.length === 0) {
      res.json([]);
      return;
    }

    const clubs = await db.select().from(clubsTable)
      .where(inArray(clubsTable.id, clubIds));

    res.json(clubs);
  } catch (err) {
    req.log.error(err, "My clubs error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/join", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const inviteCode =
      typeof body.inviteCode === "string" ? body.inviteCode.trim() : "";
    if (!inviteCode) {
      res.status(400).json({ error: "Validation error", message: "inviteCode is required" });
      return;
    }

    const [club] = await db.select().from(clubsTable).where(eq(clubsTable.inviteCode, inviteCode)).limit(1);
    if (!club) {
      res.status(404).json({ error: "Not found", message: "Invalid invite code" });
      return;
    }

    const existing = await db.select().from(clubMembersTable)
      .where(and(eq(clubMembersTable.clubId, club.id), eq(clubMembersTable.userId, req.user!.userId)));
    if (existing.length > 0) {
      res.status(400).json({ error: "Bad request", message: "Already a member" });
      return;
    }

    await db.insert(clubMembersTable).values({ clubId: club.id, userId: req.user!.userId, role: "member" });
    await db.update(clubsTable).set({ memberCount: club.memberCount + 1 }).where(eq(clubsTable.id, club.id));

    res.json({ message: `Joined club "${club.name}" successfully` });
  } catch (err) {
    req.log.error(err, "Join club error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const sport = typeof body.sport === "string" ? body.sport.trim() : "";
    const city = typeof body.city === "string" ? body.city.trim() : "";
    const description = typeof body.description === "string" ? body.description : undefined;
    const logoUrl = typeof body.logoUrl === "string" ? body.logoUrl : undefined;
    const isPublic = body.isPublic;
    if (!name || !sport || !city) {
      res.status(400).json({ error: "Validation error", message: "name, sport, city are required" });
      return;
    }

    const inviteCode = crypto.randomBytes(4).toString("hex").toUpperCase();
    const [club] = await db.insert(clubsTable).values({
      name,
      description,
      sport,
      city,
      logoUrl,
      inviteCode,
      ownerId: req.user!.userId,
      isPublic: isPublic !== false,
    }).returning();

    await db.insert(clubMembersTable).values({ clubId: club.id, userId: req.user!.userId, role: "owner" });

    res.status(201).json(club);
  } catch (err) {
    req.log.error(err, "Create club error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:clubId", async (req: AuthRequest, res) => {
  try {
    const clubId = parseInt(String(req.params.clubId), 10);
    const [club] = await db.select().from(clubsTable).where(eq(clubsTable.id, clubId)).limit(1);
    if (!club) { res.status(404).json({ error: "Not found" }); return; }

    const memberships = await db.select().from(clubMembersTable).where(eq(clubMembersTable.clubId, clubId));
    const userIds = memberships.map(m => m.userId);
    const users = userIds.length > 0
      ? await db.select({ id: usersTable.id, name: usersTable.name, email: usersTable.email }).from(usersTable)
          .where(inArray(usersTable.id, userIds))
      : [];
    const userMap = Object.fromEntries(users.map(u => [u.id, u]));

    const members = memberships.map(m => ({
      id: m.id, clubId: m.clubId, userId: m.userId,
      userName: userMap[m.userId]?.name || "Unknown",
      userEmail: userMap[m.userId]?.email || "",
      role: m.role, joinedAt: m.joinedAt,
    }));

    const events = await db.select().from(clubEventsTable)
      .where(eq(clubEventsTable.clubId, clubId)).orderBy(desc(clubEventsTable.createdAt));

    let myRole: string | null = null;
    const token = (req as any).headers?.authorization?.slice(7);
    if (token) {
      try {
        const { verifyToken } = await import("../lib/auth.js");
        const payload = verifyToken(token);
        const myMembership = memberships.find(m => m.userId === payload.userId);
        myRole = myMembership?.role || null;
      } catch { /* not auth'd */ }
    }

    res.json({ club, members, events, myRole });
  } catch (err) {
    req.log.error(err, "Get club error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:clubId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const clubId = parseInt(String(req.params.clubId), 10);
    const [club] = await db.select().from(clubsTable).where(eq(clubsTable.id, clubId)).limit(1);
    if (!club) { res.status(404).json({ error: "Not found" }); return; }
    if (club.ownerId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const b = assertJsonBody(req, res);
    if (!b) return;
    const [updated] = await db.update(clubsTable)
      .set({
        name: typeof b.name === "string" ? b.name : club.name,
        description: typeof b.description === "string" ? b.description : club.description,
        sport: typeof b.sport === "string" ? b.sport : club.sport,
        city: typeof b.city === "string" ? b.city : club.city,
        logoUrl: typeof b.logoUrl === "string" ? b.logoUrl : club.logoUrl,
        isPublic: typeof b.isPublic === "boolean" ? b.isPublic : club.isPublic,
        updatedAt: new Date(),
      })
      .where(eq(clubsTable.id, clubId)).returning();

    res.json(updated);
  } catch (err) {
    req.log.error(err, "Update club error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:clubId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const clubId = parseInt(String(req.params.clubId), 10);
    const [club] = await db.select().from(clubsTable).where(eq(clubsTable.id, clubId)).limit(1);
    if (!club) { res.status(404).json({ error: "Not found" }); return; }
    if (club.ownerId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    await db.delete(clubMembersTable).where(eq(clubMembersTable.clubId, clubId));
    await db.delete(clubEventsTable).where(eq(clubEventsTable.clubId, clubId));
    await db.delete(clubsTable).where(eq(clubsTable.id, clubId));

    res.json({ message: "Club deleted" });
  } catch (err) {
    req.log.error(err, "Delete club error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:clubId/leave", requireAuth, async (req: AuthRequest, res) => {
  try {
    const clubId = parseInt(String(req.params.clubId), 10);
    const [club] = await db.select().from(clubsTable).where(eq(clubsTable.id, clubId)).limit(1);
    if (!club) { res.status(404).json({ error: "Not found" }); return; }

    await db.delete(clubMembersTable)
      .where(and(eq(clubMembersTable.clubId, clubId), eq(clubMembersTable.userId, req.user!.userId)));

    const newCount = Math.max(0, club.memberCount - 1);
    await db.update(clubsTable).set({ memberCount: newCount }).where(eq(clubsTable.id, clubId));

    res.json({ message: "Left club successfully" });
  } catch (err) {
    req.log.error(err, "Leave club error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:clubId/events", async (req, res) => {
  try {
    const clubId = parseInt(String(req.params.clubId), 10);
    const events = await db.select().from(clubEventsTable)
      .where(eq(clubEventsTable.clubId, clubId)).orderBy(desc(clubEventsTable.createdAt));
    res.json(events);
  } catch (err) {
    req.log.error(err, "Get club events error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:clubId/events", requireAuth, async (req: AuthRequest, res) => {
  try {
    const clubId = parseInt(String(req.params.clubId), 10);
    const body = assertJsonBody(req, res);
    if (!body) return;
    const { title, description, eventType, eventDate, startTime, endTime, venueId, venueName } = body;

    const [event] = await db.insert(clubEventsTable).values({
      clubId,
      title: title as string,
      description: description as string | undefined,
      eventType: normalizeClubEventType(eventType),
      eventDate: eventDate as string,
      startTime: startTime as string,
      endTime: endTime as string,
      venueId: venueId as number | undefined,
      venueName: venueName as string | undefined,
      createdBy: req.user!.userId,
    }).returning();

    res.status(201).json(event);
  } catch (err) {
    req.log.error(err, "Create club event error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
