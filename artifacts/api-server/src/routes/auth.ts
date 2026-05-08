import { Router } from "express";
import { db } from "@workspace/db";
import { userInvitesTable, usersTable } from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";
import {
  signToken,
  hashPassword,
  comparePassword,
  requireAuth,
  type AuthRequest,
} from "../lib/auth.js";
import { assertJsonBody } from "../lib/json-body.js";
import crypto from "crypto";

const router = Router();

router.post("/register", async (req, res) => {
  try {
    const raw = assertJsonBody(req, res);
    if (!raw) return;
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    const email = typeof raw.email === "string" ? raw.email.trim() : "";
    const password = typeof raw.password === "string" ? raw.password : "";
    const phone = typeof raw.phone === "string" ? raw.phone : undefined;
    const language = typeof raw.language === "string" ? raw.language : undefined;
    const accountType = typeof raw.accountType === "string" ? raw.accountType : undefined;

    if (!name || !email || !password) {
      res.status(400).json({ error: "Validation error", message: "name, email and password are required" });
      return;
    }

    const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Validation error", message: "Email already in use" });
      return;
    }

    // Public registration: player or venue_manager only.
    // cafe_owner is invite-only (see /auth/accept-invite).
    const role =
      accountType === "venue_owner" || accountType === "venue_manager"
        ? "venue_manager"
        : "player";

    const languageNorm: "en" | "ur" = language === "ur" ? "ur" : "en";

    const passwordHash = await hashPassword(password);
    const [user] = await db.insert(usersTable).values({
      name,
      email,
      passwordHash,
      phone: phone || null,
      role,
      language: languageNorm,
    }).returning();

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        language: user.language,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
      token,
    });
  } catch (err) {
    req.log.error(err, "Register error");
    const dev = process.env.NODE_ENV === "development";
    res.status(500).json({
      error: "Internal server error",
      ...(dev && err instanceof Error ? { message: err.message } : {}),
    });
  }
});

router.post("/accept-invite", async (req, res) => {
  try {
    const raw = assertJsonBody(req, res);
    if (!raw) return;
    const token = typeof raw.token === "string" ? raw.token.trim() : "";
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    const password = typeof raw.password === "string" ? raw.password : "";
    const phone = typeof raw.phone === "string" ? raw.phone : undefined;

    if (!token || !name || !password) {
      res.status(400).json({ error: "Validation error", message: "token, name and password are required" });
      return;
    }

    const [invite] = await db
      .select()
      .from(userInvitesTable)
      .where(eq(userInvitesTable.token, token))
      .limit(1);

    if (!invite) {
      res.status(404).json({ error: "Not found", message: "Invite not found" });
      return;
    }

    const now = new Date();
    if (invite.status !== "pending" || invite.expiresAt.getTime() <= now.getTime()) {
      res.status(400).json({ error: "Bad request", message: "Invite is not valid" });
      return;
    }

    const existing = await db.select().from(usersTable).where(eq(usersTable.email, invite.email)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Validation error", message: "Email already in use" });
      return;
    }

    const passwordHash = await hashPassword(password);
    const [user] = await db.insert(usersTable).values({
      name,
      email: invite.email,
      passwordHash,
      phone: phone || null,
      role: invite.role,
      assignedVenueId: invite.venueId,
      language: "en",
    }).returning();

    await db.update(userInvitesTable).set({
      status: "accepted",
      acceptedAt: now,
      updatedAt: now,
    }).where(eq(userInvitesTable.id, invite.id));

    const jwtToken = signToken({ userId: user.id, email: user.email, role: user.role });
    res.status(201).json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        language: user.language,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
      token: jwtToken,
    });
  } catch (err) {
    req.log.error(err, "Accept invite error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const raw = assertJsonBody(req, res);
    if (!raw) return;
    const email = typeof raw.email === "string" ? raw.email.trim() : "";
    const password = typeof raw.password === "string" ? raw.password : "";

    if (!email || !password) {
      res.status(400).json({ error: "Validation error", message: "email and password are required" });
      return;
    }

    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
    if (!user) {
      res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
      return;
    }

    const valid = await comparePassword(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
      return;
    }

    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        language: user.language,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
      token,
    });
  } catch (err) {
    req.log.error(err, "Login error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/logout", (_req, res) => {
  res.json({ message: "Logged out successfully" });
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
    if (!user) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      language: user.language,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    });
  } catch (err) {
    req.log.error(err, "Get me error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/me", requireAuth, async (req: AuthRequest, res) => {
  try {
    const raw = assertJsonBody(req, res);
    if (!raw) return;
    const name = typeof raw.name === "string" ? raw.name : undefined;
    const phone = raw.phone;
    const language = typeof raw.language === "string" ? raw.language : undefined;
    const avatarUrl = raw.avatarUrl;
    const updateData: Record<string, unknown> = { updatedAt: new Date() };
    if (name) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (language === "en" || language === "ur") updateData.language = language;
    if (avatarUrl !== undefined) updateData.avatarUrl = avatarUrl;

    const [user] = await db.update(usersTable)
      .set(updateData)
      .where(eq(usersTable.id, req.user!.userId))
      .returning();

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      language: user.language,
      avatarUrl: user.avatarUrl,
      createdAt: user.createdAt,
    });
  } catch (err) {
    req.log.error(err, "Update me error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
