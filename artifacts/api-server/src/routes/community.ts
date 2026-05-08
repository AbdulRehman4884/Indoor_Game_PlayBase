import { Router } from "express";
import { db } from "@workspace/db";
import { communityMessagesTable, usersTable } from "@workspace/db/schema";
import { eq, isNull, desc } from "drizzle-orm";
import { requireAuth, requireRole, isAdminLike, type AuthRequest } from "../lib/auth.js";
import { assertJsonBody } from "../lib/json-body.js";

const router = Router();

router.get("/messages", async (req: AuthRequest, res) => {
  try {
    const { page = "1", clubId } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = 30;
    const offset = (pageNum - 1) * limitNum;

    const condition = clubId
      ? eq(communityMessagesTable.clubId, parseInt(clubId, 10))
      : isNull(communityMessagesTable.clubId);

    const all = await db.select().from(communityMessagesTable)
      .where(condition)
      .orderBy(desc(communityMessagesTable.createdAt));

    const total = all.length;
    const messages = all.slice(offset, offset + limitNum);

    res.json({ messages, total, page: pageNum, totalPages: Math.ceil(total / limitNum) });
  } catch (err) {
    req.log.error(err, "List messages error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/messages", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const content = typeof body.content === "string" ? body.content : "";
    const type = body.type;
    const clubId = body.clubId;
    if (!content.trim()) {
      res.status(400).json({ error: "Validation error", message: "content is required" });
      return;
    }

    const msgType = (type === "announcement" && isAdminLike(req.user!.role)) ? "announcement" : "chat";

    const [user] = await db.select({ name: usersTable.name }).from(usersTable)
      .where(eq(usersTable.id, req.user!.userId)).limit(1);

    const [message] = await db.insert(communityMessagesTable).values({
      content: content.trim(),
      type: msgType,
      authorId: req.user!.userId,
      authorName: user?.name || req.user!.email,
      authorRole: req.user!.role,
      clubId: typeof clubId === "number" ? clubId : null,
    }).returning();

    res.status(201).json(message);
  } catch (err) {
    req.log.error(err, "Post message error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/messages/:messageId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const mid = parseInt(String(req.params.messageId), 10);
    const [msg] = await db.select().from(communityMessagesTable).where(eq(communityMessagesTable.id, mid)).limit(1);
    if (!msg) { res.status(404).json({ error: "Not found" }); return; }
    if (msg.authorId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    await db.delete(communityMessagesTable).where(eq(communityMessagesTable.id, mid));
    res.json({ message: "Message deleted" });
  } catch (err) {
    req.log.error(err, "Delete message error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/messages/:messageId/pin", requireAuth, requireRole("super_admin", "admin"), async (req: AuthRequest, res) => {
  try {
    const mid = parseInt(String(req.params.messageId), 10);
    const [msg] = await db.select().from(communityMessagesTable).where(eq(communityMessagesTable.id, mid)).limit(1);
    if (!msg) { res.status(404).json({ error: "Not found" }); return; }

    const [updated] = await db.update(communityMessagesTable)
      .set({ isPinned: !msg.isPinned, updatedAt: new Date() })
      .where(eq(communityMessagesTable.id, mid)).returning();

    res.json(updated);
  } catch (err) {
    req.log.error(err, "Pin message error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
