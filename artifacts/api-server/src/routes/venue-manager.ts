import { Router } from "express";
import { db } from "@workspace/db";
import { venuesTable, bookingsTable } from "@workspace/db/schema";
import { eq, and, sql, desc, count, sum } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../lib/auth.js";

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

router.get("/venues", requireAuth, requireRole("venue_manager", "admin"), async (req: AuthRequest, res) => {
  try {
    const venues = await db.select().from(venuesTable)
      .where(eq(venuesTable.ownerId, req.user!.userId))
      .orderBy(desc(venuesTable.createdAt));
    res.json(venues);
  } catch (err) {
    req.log.error(err, "Get my venues error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bookings", requireAuth, requireRole("venue_manager", "admin"), async (req: AuthRequest, res) => {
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
      .where(sql`${bookingsTable.venue_id} = ANY(${myVenueIds})`)
      .orderBy(desc(bookingsTable.createdAt));

    if (venueId) allBookings = allBookings.filter(b => b.venueId === parseInt(venueId, 10));
    if (status) allBookings = allBookings.filter(b => b.status === status);

    const total = allBookings.length;
    const paginated = allBookings.slice(offset, offset + limitNum);

    const venueIdsUsed = [...new Set(paginated.map(b => b.venueId))];
    const venues = venueIdsUsed.length > 0
      ? await db.select().from(venuesTable).where(sql`${venuesTable.id} = ANY(${venueIdsUsed})`)
      : [];
    const venueMap = Object.fromEntries(venues.map(v => [v.id, v]));

    res.json({
      bookings: paginated.map(b => formatBooking(b, venueMap[b.venueId])),
      total, page: pageNum, totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error(err, "Get venue manager bookings error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/stats", requireAuth, requireRole("venue_manager", "admin"), async (req: AuthRequest, res) => {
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
      .where(sql`${bookingsTable.venue_id} = ANY(${myVenueIds})`);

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

    res.json({
      totalVenues, totalBookings, totalRevenue, pendingBookings,
      confirmedBookings, todayBookings,
      recentBookings: recentRaw.map(b => formatBooking(b, venueMap[b.venueId])),
      revenueByMonth,
    });
  } catch (err) {
    req.log.error(err, "Venue manager stats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
