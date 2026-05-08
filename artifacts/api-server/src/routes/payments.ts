import { Router } from "express";
import { db } from "@workspace/db";
import {
  bookingsTable,
  venuesTable,
  bookingPaymentSplitsTable,
} from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";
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

/** PKR-friendly cent split so totals always match */
function splitAmountsPkr(total: number, parts: number): number[] {
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / parts);
  const out: number[] = [];
  let allocated = 0;
  for (let i = 0; i < parts - 1; i++) {
    out.push(base / 100);
    allocated += base;
  }
  out.push((cents - allocated) / 100);
  return out;
}

async function listSplits(bookingId: number) {
  return db
    .select()
    .from(bookingPaymentSplitsTable)
    .where(eq(bookingPaymentSplitsTable.bookingId, bookingId));
}

router.post("/initiate", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const bookingIdRaw = body.bookingId;
    const bookingId =
      typeof bookingIdRaw === "number"
        ? bookingIdRaw
        : typeof bookingIdRaw === "string"
          ? parseInt(bookingIdRaw, 10)
          : NaN;
    const paymentMethod = typeof body.paymentMethod === "string" ? body.paymentMethod : undefined;

    if (!Number.isFinite(bookingId)) {
      res.status(400).json({ error: "Validation error", message: "bookingId required" });
      return;
    }

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);
    if (!booking) {
      res.status(404).json({ error: "Not found", message: "Booking not found" });
      return;
    }

    if (booking.userId !== req.user!.userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const splits = await listSplits(bookingId);
    if (splits.length > 0) {
      res.status(400).json({
        error: "Split payment active",
        message:
          "This booking is set up for split pay. Complete each share via the invite links, or ask support to reset.",
      });
      return;
    }

    const paymentId = `PAY-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

    const gatewayHint =
      paymentMethod === "mobile_wallet"
        ? "JazzCash / EasyPaisa / SadaPay (production: merchant API)"
        : paymentMethod;

    res.json({
      paymentId,
      bookingId: booking.id,
      amount: booking.totalAmount,
      currency: "PKR",
      status: "pending",
      redirectUrl: null,
      gatewayHint,
    });
  } catch (err) {
    req.log.error(err, "Initiate payment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/confirm", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const paymentId = typeof body.paymentId === "string" ? body.paymentId : "";
    const bookingIdRaw = body.bookingId;
    const bookingId =
      typeof bookingIdRaw === "number"
        ? bookingIdRaw
        : typeof bookingIdRaw === "string"
          ? parseInt(bookingIdRaw, 10)
          : NaN;
    if (!paymentId || !Number.isFinite(bookingId)) {
      res.status(400).json({ error: "Validation error", message: "paymentId and bookingId required" });
      return;
    }

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);
    if (!booking) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    if (booking.userId !== req.user!.userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const splits = await listSplits(bookingId);
    if (splits.length > 0) {
      res.status(400).json({
        error: "Split payment active",
        message: "Use split share links to pay each portion.",
      });
      return;
    }

    const [updated] = await db
      .update(bookingsTable)
      .set({
        status: "confirmed",
        paymentStatus: "paid",
        paymentId,
        updatedAt: new Date(),
      })
      .where(eq(bookingsTable.id, bookingId))
      .returning();

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, booking.venueId)).limit(1);
    req.log.info({ bookingId, userId: booking.userId }, "NOTIFY_SIM: booking confirmed (email/SMS in production)");
    await notifyUser(
      booking.userId,
      "Booking confirmed",
      `Your booking at ${venue?.name || "venue"} on ${booking.bookingDate} is confirmed (PKR ${booking.totalAmount}).`,
      "booking",
    );
    res.json(formatBooking(updated, venue));
  } catch (err) {
    req.log.error(err, "Confirm payment error");
    res.status(500).json({ error: "Internal server error" });
  }
});

/** Lead booker: create 2–4 equal shares + invite tokens (Pakistan split pay MVP). */
router.post("/split/setup", requireAuth, async (req: AuthRequest, res) => {
  try {
    const raw = assertJsonBody(req, res);
    if (!raw) return;
    const bookingIdRaw = raw.bookingId;
    const bookingId =
      typeof bookingIdRaw === "number"
        ? bookingIdRaw
        : typeof bookingIdRaw === "string"
          ? parseInt(bookingIdRaw, 10)
          : NaN;
    const splitCount = typeof raw.splitCount === "number" ? raw.splitCount : NaN;
    const localGateway = typeof raw.localGateway === "string" ? raw.localGateway : undefined;

    if (!Number.isFinite(bookingId) || typeof splitCount !== "number") {
      res.status(400).json({ error: "Validation error", message: "bookingId and splitCount required" });
      return;
    }

    if (splitCount < 2 || splitCount > 4 || !Number.isInteger(splitCount)) {
      res.status(400).json({ error: "Validation error", message: "splitCount must be 2, 3, or 4" });
      return;
    }

    const allowedGw = ["jazzcash", "easypaisa", "mobile_wallet", "card", "bank_transfer"];
    const gw =
      localGateway && allowedGw.includes(localGateway) ? localGateway : "mobile_wallet";

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);
    if (!booking) {
      res.status(404).json({ error: "Not found", message: "Booking not found" });
      return;
    }

    if (booking.userId !== req.user!.userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    if (booking.paymentStatus === "paid" || booking.status === "confirmed") {
      res.status(400).json({ error: "Already paid", message: "Booking is already confirmed" });
      return;
    }

    const existing = await listSplits(bookingId);
    if (existing.some((s) => s.status === "paid")) {
      res.status(409).json({
        error: "Conflict",
        message: "Some shares are already paid; cannot reset split.",
      });
      return;
    }

    if (existing.length > 0) {
      await db.delete(bookingPaymentSplitsTable).where(eq(bookingPaymentSplitsTable.bookingId, bookingId));
    }

    const amounts = splitAmountsPkr(booking.totalAmount, splitCount);
    const rows = [] as (typeof bookingPaymentSplitsTable.$inferSelect)[];

    for (let i = 0; i < splitCount; i++) {
      const token = crypto.randomBytes(24).toString("hex");
      const [row] = await db
        .insert(bookingPaymentSplitsTable)
        .values({
          bookingId,
          shareIndex: i + 1,
          amount: amounts[i]!,
          status: "pending",
          inviteToken: token,
          localGateway: gw,
        })
        .returning();
      rows.push(row!);
    }

    await db
      .update(bookingsTable)
      .set({ paymentStatus: "partial", updatedAt: new Date() })
      .where(eq(bookingsTable.id, bookingId));

    await notifyUser(
      booking.userId,
      "Split payment setup",
      `Share ${splitCount} payment links with your friends. Booking confirms when all shares are paid.`,
      "booking",
    );

    res.status(201).json({
      bookingId,
      splitCount,
      localGateway: gw,
      shares: rows.map((r) => ({
        shareIndex: r.shareIndex,
        amount: r.amount,
        inviteToken: r.inviteToken,
        status: r.status,
      })),
    });
  } catch (err) {
    req.log.error(err, "Split setup error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/split/booking/:bookingId", requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = parseInt(String(req.params.bookingId ?? "0"), 10);
    if (!bookingId) {
      res.status(400).json({ error: "Invalid booking id" });
      return;
    }

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, bookingId)).limit(1);
    if (!booking) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    if (booking.userId !== req.user!.userId) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    const shares = await listSplits(bookingId);
    return res.json({
      bookingId,
      totalAmount: booking.totalAmount,
      paymentStatus: booking.paymentStatus,
      shares: shares.map((s) => ({
        shareIndex: s.shareIndex,
        amount: s.amount,
        status: s.status,
        inviteToken: s.inviteToken,
      })),
    });
  } catch (err) {
    req.log.error(err, "Split status error");
    return res.status(500).json({ error: "Internal server error" });
  }
});

/** Friend opens link — no auth. Starts a mock wallet payment for one share. */
router.post("/split/initiate-share", async (req, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const inviteToken = typeof body.inviteToken === "string" ? body.inviteToken : "";
    const paymentMethod = typeof body.paymentMethod === "string" ? body.paymentMethod : undefined;

    if (!inviteToken) {
      res.status(400).json({ error: "inviteToken required" });
      return;
    }

    const [share] = await db
      .select()
      .from(bookingPaymentSplitsTable)
      .where(eq(bookingPaymentSplitsTable.inviteToken, inviteToken))
      .limit(1);

    if (!share) {
      res.status(404).json({ error: "Invalid or expired invite" });
      return;
    }

    if (share.status === "paid") {
      res.status(400).json({ error: "Already paid", message: "This share was already paid." });
      return;
    }

    const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, share.bookingId)).limit(1);
    if (!booking) {
      res.status(404).json({ error: "Booking missing" });
      return;
    }

    const paymentId = `SHARE-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;
    const method = paymentMethod || share.localGateway || "mobile_wallet";

    const label =
      method === "jazzcash"
        ? "JazzCash"
        : method === "easypaisa"
          ? "EasyPaisa"
          : "Mobile wallet";

    res.json({
      paymentId,
      bookingId: share.bookingId,
      shareIndex: share.shareIndex,
      amount: share.amount,
      currency: "PKR",
      status: "pending",
      redirectUrl: null,
      gatewayHint: `${label}: production mein merchant redirect yahan aayega (MPIN / OTP flow).`,
    });
  } catch (err) {
    req.log.error(err, "Split initiate-share error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/split/confirm-share", async (req, res) => {
  try {
    const body = assertJsonBody(req, res);
    if (!body) return;
    const inviteToken = typeof body.inviteToken === "string" ? body.inviteToken : "";
    const paymentId = typeof body.paymentId === "string" ? body.paymentId : "";

    if (!inviteToken || !paymentId) {
      res.status(400).json({ error: "inviteToken and paymentId required" });
      return;
    }

    const [share] = await db
      .select()
      .from(bookingPaymentSplitsTable)
      .where(eq(bookingPaymentSplitsTable.inviteToken, inviteToken))
      .limit(1);

    if (!share) {
      res.status(404).json({ error: "Invalid invite" });
      return;
    }

    if (share.status === "paid") {
      const [booking] = await db.select().from(bookingsTable).where(eq(bookingsTable.id, share.bookingId)).limit(1);
      const [venue] = booking
        ? await db.select().from(venuesTable).where(eq(venuesTable.id, booking.venueId)).limit(1)
        : [undefined];
      const allShares = await listSplits(share.bookingId);
      const allPaid = allShares.every((s) => s.status === "paid");
      res.json({
        sharePaid: false,
        allPaid,
        alreadyPaid: true,
        booking: booking ? formatBooking(booking, venue) : null,
      });
      return;
    }

    await db
      .update(bookingPaymentSplitsTable)
      .set({
        status: "paid",
        paymentId,
        updatedAt: new Date(),
      })
      .where(eq(bookingPaymentSplitsTable.id, share.id));

    const allShares = await listSplits(share.bookingId);
    const allPaid = allShares.every((s) => s.status === "paid");

    let bookingRow = await db.select().from(bookingsTable).where(eq(bookingsTable.id, share.bookingId)).limit(1).then((r) => r[0]);

    if (allPaid && bookingRow && bookingRow.paymentStatus !== "paid") {
      await db
        .update(bookingsTable)
        .set({
          status: "confirmed",
          paymentStatus: "paid",
          paymentId: `SPLIT-ALL-${share.bookingId}`,
          updatedAt: new Date(),
        })
        .where(eq(bookingsTable.id, share.bookingId));
      bookingRow = await db.select().from(bookingsTable).where(eq(bookingsTable.id, share.bookingId)).limit(1).then((r) => r[0]!);
      req.log.info(
        { bookingId: share.bookingId },
        "NOTIFY_SIM: split complete — booking confirmed (email/SMS all payers in production)",
      );
      const [v] = await db.select().from(venuesTable).where(eq(venuesTable.id, bookingRow.venueId)).limit(1);
      await notifyUser(
        bookingRow.userId,
        "Booking confirmed",
        `All split payments received. ${v?.name || "Venue"} — ${bookingRow.bookingDate}.`,
        "booking",
      );
    }

    const [venue] = bookingRow
      ? await db.select().from(venuesTable).where(eq(venuesTable.id, bookingRow.venueId)).limit(1)
      : [undefined];

    res.json({
      sharePaid: true,
      allPaid,
      alreadyPaid: false,
      booking: bookingRow ? formatBooking(bookingRow, venue) : null,
    });
  } catch (err) {
    req.log.error(err, "Split confirm-share error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
