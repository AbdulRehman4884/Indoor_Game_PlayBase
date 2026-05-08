import { Router } from "express";
import { db } from "@workspace/db";
import { userInvitesTable, venuesTable, bookingsTable, cafeItemsTable, cafeCommissionsTable } from "@workspace/db/schema";
import { eq, and, sql, desc, count, sum, inArray } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../lib/auth.js";
import crypto from "crypto";

const router = Router();

function formatBooking(booking: typeof bookingsTable.$inferSelect, venue?: typeof venuesTable.$inferSelect) {
  return {
    id: booking.id, userId: booking.userId, venueId: booking.venueId,
    venueName: venue?.name || "", venueCity: venue?.city || "",
    venueAddress: venue?.address || "", venueImage: venue?.imageUrl || null,
    sport: booking.sport, bookingDate: booking.bookingDate,
    startTime: booking.startTime, endTime: booking.endTime,
    durationHours: booking.durationHours, totalAmount: booking.totalAmount,
    status: booking.status, paymentStatus: booking.paymentStatus,
    qrCode: booking.qrCode,
    checkInTime: booking.checkInTime ? booking.checkInTime.toISOString() : null,
    cancellationReason: booking.cancellationReason, createdAt: booking.createdAt.toISOString(),
  };
}

router.get("/venues", requireAuth, requireRole("venue_manager"), async (req: AuthRequest, res) => {
  try {
    const venues = await db.select().from(venuesTable)
      .where(eq(venuesTable.ownerId, req.user!.userId))
      .orderBy(desc(venuesTable.createdAt));
    return res.json(venues);
  } catch (err) {
    req.log.error(err, "Get my venues error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bookings", requireAuth, requireRole("venue_manager"), async (req: AuthRequest, res) => {
  try {
    const { venueId, status, page = "1" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = 10;
    const offset = (pageNum - 1) * limitNum;

    // Get my venue IDs
    const myVenues = await db.select({ id: venuesTable.id }).from(venuesTable)
      .where(eq(venuesTable.ownerId, req.user!.userId));
    const myVenueIds = myVenues.map(v => v.id);

    if (myVenueIds.length === 0) {
      return res.json({ bookings: [], total: 0, page: pageNum, totalPages: 0 });
    }

    let allBookings = await db.select().from(bookingsTable)
      .where(inArray(bookingsTable.venueId, myVenueIds))
      .orderBy(desc(bookingsTable.createdAt));

    if (venueId) allBookings = allBookings.filter(b => b.venueId === parseInt(venueId, 10));
    if (status) allBookings = allBookings.filter(b => b.status === status);

    const total = allBookings.length;
    const paginated = allBookings.slice(offset, offset + limitNum);

    const venueIdsUsed = [...new Set(paginated.map(b => b.venueId))];
    const venues = venueIdsUsed.length > 0
      ? await db.select().from(venuesTable).where(inArray(venuesTable.id, venueIdsUsed))
      : [];
    const venueMap = Object.fromEntries(venues.map(v => [v.id, v]));

    return res.json({
      bookings: paginated.map(b => formatBooking(b, venueMap[b.venueId])),
      total, page: pageNum, totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error(err, "Get venue manager bookings error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/stats", requireAuth, requireRole("venue_manager"), async (req: AuthRequest, res) => {
  try {
    const myVenues = await db.select().from(venuesTable)
      .where(eq(venuesTable.ownerId, req.user!.userId));
    const myVenueIds = myVenues.map(v => v.id);
    const totalVenues = myVenues.length;

    if (myVenueIds.length === 0) {
      return res.json({
        totalVenues: 0, totalBookings: 0, totalRevenue: 0,
        pendingBookings: 0, confirmedBookings: 0, todayBookings: 0,
        recentBookings: [], revenueByMonth: [],
      });
    }

    const allBookings = await db.select().from(bookingsTable)
      .where(inArray(bookingsTable.venueId, myVenueIds));

    const totalBookings = allBookings.length;
    const totalRevenue = allBookings
      .filter(b => b.paymentStatus === "paid")
      .reduce((sum, b) => sum + b.totalAmount, 0);
    const pendingBookings = allBookings.filter(b => b.status === "pending").length;
    const confirmedBookings = allBookings.filter(b => b.status === "confirmed" || b.status === "checked_in").length;

    const today = new Date().toISOString().split("T")[0];
    const todayBookings = allBookings.filter(b => b.bookingDate === today).length;

    const recentRaw = allBookings
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5);

    const venueMap = Object.fromEntries(myVenues.map(v => [v.id, v]));

    // Revenue by month
    const monthMap: Record<string, number> = {};
    allBookings.filter(b => b.paymentStatus === "paid").forEach(b => {
      const month = new Date(b.createdAt).toLocaleString("en-US", { month: "short", year: "numeric" });
      monthMap[month] = (monthMap[month] || 0) + b.totalAmount;
    });
    const revenueByMonth = Object.entries(monthMap).map(([month, revenue]) => ({ month, revenue })).slice(-6);

    return res.json({
      totalVenues, totalBookings, totalRevenue, pendingBookings,
      confirmedBookings, todayBookings,
      recentBookings: recentRaw.map(b => formatBooking(b, venueMap[b.venueId])),
      revenueByMonth,
    });
  } catch (err) {
    req.log.error(err, "Venue manager stats error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/cafe-items", requireAuth, requireRole("venue_manager"), async (req: AuthRequest, res) => {
  try {
    const myVenues = await db.select({ id: venuesTable.id }).from(venuesTable)
      .where(eq(venuesTable.ownerId, req.user!.userId));
    const myVenueIds = myVenues.map(v => v.id);
    if (myVenueIds.length === 0) return res.json([]);

    const items = await db.select().from(cafeItemsTable)
      .where(inArray(cafeItemsTable.venueId, myVenueIds))
      .orderBy(desc(cafeItemsTable.createdAt));
    return res.json(items);
  } catch (err) {
    req.log.error(err, "Get cafe items error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/cafe-items", requireAuth, requireRole("venue_manager"), async (req: AuthRequest, res) => {
  try {
    const raw = req.body as Record<string, unknown>;
    const venueId = typeof raw.venueId === "number" ? raw.venueId : parseInt(String(raw.venueId || ""), 10);
    const name = typeof raw.name === "string" ? raw.name.trim() : "";
    const description = typeof raw.description === "string" ? raw.description.trim() : null;
    const price = typeof raw.price === "number" ? raw.price : parseFloat(String(raw.price ?? ""));
    const isActive = typeof raw.isActive === "boolean" ? raw.isActive : true;

    if (!venueId || !name || !Number.isFinite(price) || price < 0) {
      return res.status(400).json({ error: "Validation error", message: "venueId, name, price are required" });
    }

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    if (!venue || venue.ownerId !== req.user!.userId) {
      return res.status(403).json({ error: "Forbidden", message: "You can only add items to your own venue" });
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

router.patch("/venues/:venueId/owner-share", requireAuth, requireRole("venue_manager"), async (req: AuthRequest, res) => {
  try {
    const venueId = parseInt(String(req.params.venueId ?? ""), 10);
    const raw = req.body as Record<string, unknown>;
    const ownerSharePercentage =
      typeof raw.ownerSharePercentage === "number"
        ? raw.ownerSharePercentage
        : parseFloat(String(raw.ownerSharePercentage ?? ""));

    if (!Number.isFinite(ownerSharePercentage) || ownerSharePercentage < 0 || ownerSharePercentage > 100) {
      return res.status(400).json({ error: "Validation error", message: "ownerSharePercentage must be between 0 and 100" });
    }

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    if (!venue || venue.ownerId !== req.user!.userId) {
      return res.status(403).json({ error: "Forbidden", message: "You can only update your own venue" });
    }

    const [updated] = await db.update(venuesTable).set({
      ownerSharePercentage,
      updatedAt: new Date(),
    }).where(eq(venuesTable.id, venueId)).returning();

    return res.json(updated);
  } catch (err) {
    req.log.error(err, "Update owner share error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/invites", requireAuth, requireRole("venue_manager"), async (req: AuthRequest, res) => {
  try {
    const raw = req.body as Record<string, unknown>;
    const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
    const venueId = typeof raw.venueId === "number" ? raw.venueId : parseInt(String(raw.venueId || ""), 10);
    const role = raw.role === "cafe_owner" ? "cafe_owner" : null;

    if (!email || !Number.isFinite(venueId) || !role) {
      return res.status(400).json({ error: "Validation error", message: "email, venueId, role=cafe_owner are required" });
    }

    // Ensure venue belongs to this manager.
    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    if (!venue || venue.ownerId !== req.user!.userId) {
      return res.status(403).json({ error: "Forbidden", message: "You can only invite for your own venue" });
    }

    const token = crypto.randomBytes(24).toString("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);

    const [invite] = await db.insert(userInvitesTable).values({
      email,
      role,
      venueId,
      token,
      invitedBy: req.user!.userId,
      expiresAt,
    }).returning();

    const inviteLink = `/invite?token=${encodeURIComponent(invite.token)}`;
    return res.status(201).json({ invite, inviteLink });
  } catch (err) {
    req.log.error(err, "Create venue invite error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/finance/cafe-commission", requireAuth, requireRole("venue_manager"), async (req: AuthRequest, res) => {
  try {
    const { from, to } = req.query as Record<string, string | undefined>;

    const myVenues = await db.select({ id: venuesTable.id, ownerSharePercentage: venuesTable.ownerSharePercentage })
      .from(venuesTable)
      .where(eq(venuesTable.ownerId, req.user!.userId));

    const myVenueIds = myVenues.map(v => v.id);
    if (myVenueIds.length === 0) {
      return res.json({
        totalCafePurchases: 0,
        totalCommission: 0,
        ownerSharePercentage: 0,
        commissionByDay: [],
      });
    }

    // Treat YYYY-MM-DD as a whole-day range in local time.
    const fromDate = from ? new Date(`${from}T00:00:00`) : new Date(Date.now() - 30 * 86400 * 1000);
    const toDateExclusive = (() => {
      if (!to) return new Date(Date.now() + 86400 * 1000);
      const d = new Date(`${to}T00:00:00`);
      d.setDate(d.getDate() + 1);
      return d;
    })();

    const whereClause = and(
      inArray(cafeCommissionsTable.venueId, myVenueIds),
      sql`${cafeCommissionsTable.createdAt} >= ${fromDate}`,
      sql`${cafeCommissionsTable.createdAt} < ${toDateExclusive}`,
    );

    const dayExpr = sql<string>`to_char(${cafeCommissionsTable.createdAt}, 'YYYY-MM-DD')`;

    const commissionByDay = await db.select({
      day: dayExpr,
      commissionAmount: sum(cafeCommissionsTable.commissionAmount),
    })
      .from(cafeCommissionsTable)
      .where(whereClause)
      .groupBy(dayExpr)
      .orderBy(dayExpr);

    // Totals (count distinct cafe purchases, total commission sum)
    const [totals] = await db.select({
      totalCafePurchases: sql<number>`count(distinct ${cafeCommissionsTable.cafePurchaseId})`,
      totalCommission: sql<number>`coalesce(sum(${cafeCommissionsTable.commissionAmount}), 0)`,
    })
      .from(cafeCommissionsTable)
      .where(whereClause);

    const ownerSharePercentage =
      myVenues.length === 1 ? myVenues[0].ownerSharePercentage ?? 0 : 0;

    return res.json({
      totalCafePurchases: totals?.totalCafePurchases ?? 0,
      totalCommission: totals?.totalCommission ?? 0,
      ownerSharePercentage,
      commissionByDay: commissionByDay.map(r => ({
        day: r.day,
        commissionAmount: parseFloat((r.commissionAmount as any) ?? "0") || 0,
      })),
    });
  } catch (err) {
    req.log.error(err, "Venue finance cafe commission error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
