import { Router } from "express";
import { db } from "@workspace/db";
import { bookingsTable, venuesTable, usersTable } from "@workspace/db/schema";
import { eq, sql, desc, count, sum, ilike, and } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../lib/auth.js";

const router = Router();

function formatBooking(booking: typeof bookingsTable.$inferSelect, venue?: typeof venuesTable.$inferSelect) {
  return {
    id: booking.id,
    userId: booking.userId,
    venueId: booking.venueId,
    venueName: venue?.name || "",
    venueCity: venue?.city || "",
    venueAddress: venue?.address || "",
    venueImage: venue?.imageUrl || null,
    sport: booking.sport,
    bookingDate: booking.bookingDate,
    startTime: booking.startTime,
    endTime: booking.endTime,
    durationHours: booking.durationHours,
    totalAmount: booking.totalAmount,
    status: booking.status,
    paymentStatus: booking.paymentStatus,
    qrCode: booking.qrCode,
    checkInTime: booking.checkInTime ? booking.checkInTime.toISOString() : null,
    cancellationReason: booking.cancellationReason,
    createdAt: booking.createdAt.toISOString(),
  };
}

router.get("/stats", requireAuth, requireRole("admin", "venue_manager"), async (req, res) => {
  try {
    const [totalVenues] = await db.select({ count: count() }).from(venuesTable);
    const [totalUsers] = await db.select({ count: count() }).from(usersTable);
    const [totalBookings] = await db.select({ count: count() }).from(bookingsTable);
    const [totalRevenue] = await db.select({
      sum: sum(bookingsTable.totalAmount)
    }).from(bookingsTable).where(eq(bookingsTable.paymentStatus, "paid"));

    const [pendingBookings] = await db.select({ count: count() }).from(bookingsTable)
      .where(eq(bookingsTable.status, "pending"));
    const [confirmedBookings] = await db.select({ count: count() }).from(bookingsTable)
      .where(eq(bookingsTable.status, "confirmed"));
    const [cancelledBookings] = await db.select({ count: count() }).from(bookingsTable)
      .where(eq(bookingsTable.status, "cancelled"));

    const recentBookingsRaw = await db.select().from(bookingsTable)
      .orderBy(desc(bookingsTable.createdAt))
      .limit(5);

    const venueIds = [...new Set(recentBookingsRaw.map(b => b.venueId))];
    const venues = venueIds.length > 0
      ? await db.select().from(venuesTable).where(sql`${venuesTable.id} = ANY(${venueIds})`)
      : [];
    const venueMap = Object.fromEntries(venues.map(v => [v.id, v]));

    // Revenue by month (last 6 months)
    const revenueByMonth = await db.execute(sql`
      SELECT 
        TO_CHAR(created_at, 'Mon YYYY') as month,
        SUM(total_amount) as revenue
      FROM bookings
      WHERE payment_status = 'paid' 
        AND created_at >= NOW() - INTERVAL '6 months'
      GROUP BY TO_CHAR(created_at, 'Mon YYYY'), DATE_TRUNC('month', created_at)
      ORDER BY DATE_TRUNC('month', created_at)
    `);

    // Top venues
    const topVenues = await db.execute(sql`
      SELECT 
        v.id,
        v.name,
        COUNT(b.id)::integer as bookings,
        COALESCE(SUM(b.total_amount), 0) as revenue
      FROM venues v
      LEFT JOIN bookings b ON b.venue_id = v.id
      GROUP BY v.id, v.name
      ORDER BY bookings DESC
      LIMIT 5
    `);

    res.json({
      totalRevenue: parseFloat(totalRevenue.sum as string || "0") || 0,
      totalBookings: totalBookings.count || 0,
      totalVenues: totalVenues.count || 0,
      totalUsers: totalUsers.count || 0,
      pendingBookings: pendingBookings.count || 0,
      confirmedBookings: confirmedBookings.count || 0,
      cancelledBookings: cancelledBookings.count || 0,
      recentBookings: recentBookingsRaw.map(b => formatBooking(b, venueMap[b.venueId])),
      revenueByMonth: (revenueByMonth.rows as any[]).map(r => ({
        month: r.month,
        revenue: parseFloat(r.revenue) || 0,
      })),
      topVenues: (topVenues.rows as any[]).map(v => ({
        id: v.id,
        name: v.name,
        bookings: v.bookings,
        revenue: parseFloat(v.revenue) || 0,
      })),
    });
  } catch (err) {
    req.log.error(err, "Admin stats error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/bookings", requireAuth, requireRole("admin", "venue_manager"), async (req, res) => {
  try {
    const { status, venueId, page = "1" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = 10;
    const offset = (pageNum - 1) * limitNum;

    let conditions: any[] = [];
    if (status) conditions.push(eq(bookingsTable.status, status as any));
    if (venueId) conditions.push(eq(bookingsTable.venueId, parseInt(venueId, 10)));

    const allBookings = await db.select().from(bookingsTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(bookingsTable.createdAt));

    const total = allBookings.length;
    const paginated = allBookings.slice(offset, offset + limitNum);

    const venueIds = [...new Set(paginated.map(b => b.venueId))];
    const venues = venueIds.length > 0
      ? await db.select().from(venuesTable).where(sql`${venuesTable.id} = ANY(${venueIds})`)
      : [];
    const venueMap = Object.fromEntries(venues.map(v => [v.id, v]));

    res.json({
      bookings: paginated.map(b => formatBooking(b, venueMap[b.venueId])),
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error(err, "Admin list bookings error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/users", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const { page = "1", search } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = 10;
    const offset = (pageNum - 1) * limitNum;

    let conditions: any[] = [];
    if (search) {
      conditions.push(
        sql`(${usersTable.name} ILIKE ${`%${search}%`} OR ${usersTable.email} ILIKE ${`%${search}%`})`
      );
    }

    const allUsers = await db.select().from(usersTable)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(usersTable.createdAt));

    const total = allUsers.length;
    const paginated = allUsers.slice(offset, offset + limitNum);

    res.json({
      users: paginated.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        role: u.role,
        language: u.language,
        avatarUrl: u.avatarUrl,
        createdAt: u.createdAt,
      })),
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error(err, "Admin list users error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
