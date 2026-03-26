import { Router } from "express";
import { db } from "@workspace/db";
import { bookingsTable, venuesTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth, type AuthRequest } from "../lib/auth.js";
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

router.post("/initiate", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { bookingId, paymentMethod } = req.body;

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);
    if (!booking) {
      res.status(404).json({ error: "Not found", message: "Booking not found" });
      return;
    }

    if (booking.userId !== req.user!.userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const paymentId = `PAY-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

    // Simulate payment initiation (in production, integrate with a payment gateway)
    res.json({
      paymentId,
      bookingId: booking.id,
      amount: booking.totalAmount,
      currency: "PKR",
      status: "pending",
      redirectUrl: null,
    });
  } catch (err) {
    req.log.error(err, "Initiate payment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/confirm", requireAuth, async (req: AuthRequest, res) => {
  try {
    const { paymentId, bookingId } = req.body;

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);
    if (!booking) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    if (booking.userId !== req.user!.userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const [updated] = await db.update(bookingsTable)
      .set({
        status: "confirmed",
        paymentStatus: "paid",
        paymentId,
        updatedAt: new Date(),
      })
      .where(eq(bookingsTable.id, bookingId))
      .returning();

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, booking.venueId)).limit(1);
    res.json(formatBooking(updated, venue));
  } catch (err) {
    req.log.error(err, "Confirm payment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
