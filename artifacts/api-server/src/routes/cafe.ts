import { Router } from "express";
import { db } from "@workspace/db";
import { cafeItemsTable, cafePurchasesTable, cafeCommissionsTable, usersTable, venuesTable } from "@workspace/db/schema";
import { desc, eq, sum } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../lib/auth.js";

const router = Router();

async function getAssignedVenueId(uid: number): Promise<number | null> {
  const [u] = await db.select({ assignedVenueId: usersTable.assignedVenueId }).from(usersTable)
    .where(eq(usersTable.id, uid)).limit(1);
  return typeof u?.assignedVenueId === "number" ? u.assignedVenueId : null;
}

router.get("/me/venue", requireAuth, requireRole("cafe_owner"), async (req: AuthRequest, res) => {
  try {
    const venueId = await getAssignedVenueId(req.user!.userId);
    if (!venueId) return res.status(403).json({ error: "Forbidden", message: "Cafe owner is not assigned to a venue" });
    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    return res.json(venue || null);
  } catch (err) {
    req.log.error(err, "Get cafe venue error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/items", requireAuth, requireRole("cafe_owner"), async (req: AuthRequest, res) => {
  try {
    const venueId = await getAssignedVenueId(req.user!.userId);
    if (!venueId) return res.status(403).json({ error: "Forbidden", message: "No venue assigned" });
    const items = await db.select().from(cafeItemsTable)
      .where(eq(cafeItemsTable.venueId, venueId))
      .orderBy(desc(cafeItemsTable.createdAt));
    return res.json(items);
  } catch (err) {
    req.log.error(err, "List cafe items error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/items", requireAuth, requireRole("cafe_owner"), async (req: AuthRequest, res) => {
  try {
    const venueId = await getAssignedVenueId(req.user!.userId);
    if (!venueId) return res.status(403).json({ error: "Forbidden", message: "No venue assigned" });
    const raw = req.body as Record<string, unknown>;
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    const description = typeof raw.description === "string" ? raw.description.trim() : null;
    const price = typeof raw.price === "number" ? raw.price : parseFloat(String(raw.price ?? ""));
    const isActive = typeof raw.isActive === "boolean" ? raw.isActive : true;
    if (!name || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ error: "Validation error", message: "name and price are required" });
    }
    const [item] = await db.insert(cafeItemsTable).values({
      venueId,
      name,
      description,
      price,
      isActive,
      createdBy: req.user!.userId,
    }).returning();
    return res.status(201).json(item);
  } catch (err) {
    req.log.error(err, "Create cafe item error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/purchases", requireAuth, requireRole("cafe_owner"), async (req: AuthRequest, res) => {
  try {
    const venueId = await getAssignedVenueId(req.user!.userId);
    if (!venueId) return res.status(403).json({ error: "Forbidden", message: "No venue assigned" });
    const purchases = await db.select().from(cafePurchasesTable)
      .where(eq(cafePurchasesTable.venueId, venueId))
      .orderBy(desc(cafePurchasesTable.purchasedAt));
    return res.json(purchases);
  } catch (err) {
    req.log.error(err, "List cafe purchases error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/purchases", requireAuth, requireRole("cafe_owner"), async (req: AuthRequest, res) => {
  try {
    const venueId = await getAssignedVenueId(req.user!.userId);
    if (!venueId) return res.status(403).json({ error: "Forbidden", message: "No venue assigned" });
    const raw = req.body as Record<string, unknown>;
    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    const vendor = typeof raw.vendor === "string" ? raw.vendor.trim() : null;
    const amount = typeof raw.amount === "number" ? raw.amount : parseFloat(String(raw.amount ?? ""));
    if (!title || !Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({ error: "Validation error", message: "title and amount are required" });
    }

    // Ledger mode: write the commission snapshot at purchase time.
    const [purchase] = await db.transaction(async (tx) => {
      const [venue] = await tx.select({ ownerSharePercentage: venuesTable.ownerSharePercentage })
        .from(venuesTable)
        .where(eq(venuesTable.id, venueId))
        .limit(1);

      const ownerSharePercentage = venue?.ownerSharePercentage ?? 0;
      const commissionAmount = amount * ownerSharePercentage / 100;

      const [insertedPurchase] = await tx.insert(cafePurchasesTable).values({
        venueId,
        title,
        vendor,
        amount,
        createdBy: req.user!.userId,
      }).returning();

      await tx.insert(cafeCommissionsTable).values({
        cafePurchaseId: insertedPurchase.id,
        venueId,
        ownerSharePercentageAtPurchase: ownerSharePercentage,
        commissionAmount,
        createdBy: req.user!.userId,
      });

      return [insertedPurchase];
    });

    return res.status(201).json(purchase);
  } catch (err) {
    req.log.error(err, "Create cafe purchase error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/finance/summary", requireAuth, requireRole("cafe_owner"), async (req: AuthRequest, res) => {
  try {
    const venueId = await getAssignedVenueId(req.user!.userId);
    if (!venueId) return res.status(403).json({ error: "Forbidden", message: "No venue assigned" });

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    const [purchasesAgg] = await db.select({ total: sum(cafePurchasesTable.amount) })
      .from(cafePurchasesTable).where(eq(cafePurchasesTable.venueId, venueId));

    return res.json({
      venueId,
      venueName: venue?.name || "",
      ownerSharePercentage: venue?.ownerSharePercentage ?? 0,
      totalPurchases: parseFloat((purchasesAgg?.total as any) || "0") || 0,
    });
  } catch (err) {
    req.log.error(err, "Cafe finance summary error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
