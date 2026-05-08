import { Router } from "express";
import { db } from "@workspace/db";
import { notificationsTable } from "@workspace/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const rows = await db
      .select()
      .from(notificationsTable)
      .where(eq(notificationsTable.userId, req.user!.userId))
      .orderBy(desc(notificationsTable.createdAt))
      .limit(50);

    return res.json({
      notifications: rows.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        read: n.read,
        type: n.type,
        createdAt: n.createdAt.toISOString(),
      })),
      unreadCount: rows.filter((n) => !n.read).length,
    });
  } catch (err) {
    req.log.error(err, "List notifications error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:id/read", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = parseInt(String(req.params.id ?? "0"), 10);
    const [updated] = await db
      .update(notificationsTable)
      .set({ read: true })
      .where(and(eq(notificationsTable.id, id), eq(notificationsTable.userId, req.user!.userId)))
      .returning();

    if (!updated) {
      return res.status(404).json({ error: "Not found" });
    }

    return res.json({ id: updated.id, read: true });
  } catch (err) {
    req.log.error(err, "Mark notification read error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
