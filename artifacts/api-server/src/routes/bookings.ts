import { Router } from "express";
import { db } from "@workspace/db";
import { bookingsTable, venuesTable } from "@workspace/db/schema";
import { eq, and, sql, desc, inArray } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth.js";
import { assertJsonBody } from "../lib/json-body.js";
import { notifyUser } from "../lib/notify.js";
import crypto from "crypto";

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

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { status, page = "1" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = 10;
    const offset = (pageNum - 1) * limitNum;

    let conditions: ReturnType<typeof eq>[] = [eq(bookingsTable.userId, req.user!.userId)];
    if (status) {
      conditions.push(eq(bookingsTable.status, status as any));
    }

    const allBookings = await db.select().from(bookingsTable)
      .where(and(...conditions))
      .orderBy(desc(bookingsTable.createdAt));

    const total = allBookings.length;
    const paginated = allBookings.slice(offset, offset + limitNum);

    // Fetch venues
    const venueIds = [...new Set(paginated.map(b => b.venueId))];
    const venues = venueIds.length > 0
      ? await db.select().from(venuesTable).where(inArray(venuesTable.id, venueIds))
      : [];
    const venueMap = Object.fromEntries(venues.map(v => [v.id, v]));

    res.json({
      bookings: paginated.map(b => formatBooking(b, venueMap[b.venueId])),
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error(err, "List bookings error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const venueIdRaw = body.venueId;
    const venueId =
      typeof venueIdRaw === "number"
        ? venueIdRaw
        : typeof venueIdRaw === "string"
          ? parseInt(venueIdRaw, 10)
          : NaN;
    const sport = typeof body.sport === "string" ? body.sport : "";
    const bookingDate = typeof body.bookingDate === "string" ? body.bookingDate : "";
    const startTime = typeof body.startTime === "string" ? body.startTime : "";
    const endTime = typeof body.endTime === "string" ? body.endTime : "";

    if (!Number.isFinite(venueId) || !sport || !bookingDate || !startTime || !endTime) {
      res.status(400).json({ error: "Validation error", message: "All fields are required" });
      return;
    }

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    if (!venue) {
      res.status(404).json({ error: "Not found", message: "Venue not found" });
      return;
    }

    // Check for conflicts
    const conflicts = await db.select().from(bookingsTable).where(
      and(
        eq(bookingsTable.venueId, venueId),
        eq(bookingsTable.bookingDate, bookingDate),
        sql`${bookingsTable.status} NOT IN ('cancelled')`,
        sql`(${bookingsTable.startTime} < ${endTime} AND ${bookingsTable.endTime} > ${startTime})`
      )
    );

    if (conflicts.length > 0) {
      res.status(409).json({ error: "Conflict", message: "This slot is already booked" });
      return;
    }

    const startHour = parseInt(startTime.split(":")[0], 10);
    const endHour = parseInt(endTime.split(":")[0], 10);
    const durationHours = endHour - startHour;
    const totalAmount = venue.pricePerHour * durationHours;

    const qrCode = crypto.randomBytes(16).toString("hex");

    const [booking] = await db.insert(bookingsTable).values({
      userId: req.user!.userId,
      venueId,
      sport,
      bookingDate,
      startTime,
      endTime,
      durationHours,
      totalAmount,
      status: "pending",
      paymentStatus: "unpaid",
      qrCode,
    }).returning();

    await notifyUser(
      req.user!.userId,
      "Booking created",
      `Complete payment for ${venue.name} on ${bookingDate} — PKR ${totalAmount}.`,
      "booking",
    );

    res.status(201).json(formatBooking(booking, venue));
  } catch (err) {
    req.log.error(err, "Create booking error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:bookingId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = parseInt(String(req.params.bookingId), 10);
    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);

    if (!booking) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    if (booking.userId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, booking.venueId)).limit(1);
    res.json(formatBooking(booking, venue));
  } catch (err) {
    req.log.error(err, "Get booking error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/:bookingId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = parseInt(String(req.params.bookingId), 10);
    const body = assertJsonBody(req, res);
    if (!body) return;
    const reason = typeof body.reason === "string" ? body.reason : undefined;

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);

    if (!booking) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    if (booking.userId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const [updated] = await db.update(bookingsTable)
      .set({
        status: "cancelled",
        cancellationReason: reason || "Cancelled by user",
        updatedAt: new Date(),
      })
      .where(eq(bookingsTable.id, bookingId))
      .returning();

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, booking.venueId)).limit(1);
    res.json(formatBooking(updated, venue));
  } catch (err) {
    req.log.error(err, "Cancel booking error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:bookingId/checkin", requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = parseInt(String(req.params.bookingId), 10);
    const body = assertJsonBody(req, res);
    if (!body) return;
    const qrCode = typeof body.qrCode === "string" ? body.qrCode : "";

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);

    if (!booking) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    if (booking.userId !== req.user!.userId && req.user!.role !== "admin" && req.user!.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    if (booking.status === "checked_in") {
      res.status(400).json({ error: "Bad request", message: "Already checked in" });
      return;
    }

    if (booking.qrCode !== qrCode) {
      res.status(400).json({ error: "Bad request", message: "Invalid QR code" });
      return;
    }

    const [updated] = await db.update(bookingsTable)
      .set({
        status: "checked_in",
        checkInTime: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(bookingsTable.id, bookingId))
      .returning();

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, booking.venueId)).limit(1);
    res.json(formatBooking(updated, venue));
  } catch (err) {
    req.log.error(err, "Check in error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
