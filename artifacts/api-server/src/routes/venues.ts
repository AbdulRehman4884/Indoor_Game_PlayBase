import { Router } from "express";
import { db } from "@workspace/db";
import {
  venuesTable,
  bookingsTable,
  venueReviewsTable,
  usersTable,
  type VenueCourtConfig,
} from "@workspace/db/schema";
import { eq, ilike, sql, and, or, desc, count } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../lib/auth.js";
import { assertJsonBody } from "../lib/json-body.js";

const router = Router();

function parsePositiveInt(v: unknown): number | null {
  if (typeof v === "number" && Number.isInteger(v) && v > 0) return v;
  if (typeof v === "string" && /^\d+$/.test(v.trim())) return parseInt(v.trim(), 10);
  return null;
}

function parseNonNegativePrice(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v) && v >= 0) return v;
  if (typeof v === "string") {
    const n = parseFloat(v.trim());
    if (Number.isFinite(n) && n >= 0) return n;
  }
  return null;
}

function parsePercentage(v: unknown): number | null {
  const n = parseNonNegativePrice(v);
  if (n == null || n > 100) return null;
  return n;
}

function parseCourts(input: unknown): VenueCourtConfig[] {
  if (input === undefined || input === null) return [];
  if (!Array.isArray(input)) return [];
  const out: VenueCourtConfig[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const o = item as Record<string, unknown>;
    const n = typeof o.name === "string" ? o.name.trim() : "";
    const sp = Array.isArray(o.sports)
      ? o.sports
          .filter((x): x is string => typeof x === "string")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];
    const pr = parseNonNegativePrice(o.pricePerHour);
    if (!n || sp.length === 0) continue;
    out.push({ name: n, sports: sp, pricePerHour: pr });
  }
  return out;
}

function mergeVenueSports(base: string[], courts: VenueCourtConfig[]): string[] {
  const set = new Set(base.map((s) => s.toLowerCase()));
  for (const c of courts) {
    for (const s of c.sports) set.add(s.toLowerCase());
  }
  return [...set];
}

function venueMatchesSportFilter(
  v: { sports: string[] | null; courts: VenueCourtConfig[] | null },
  sportLower: string,
): boolean {
  const main = Array.isArray(v.sports) ? v.sports : [];
  if (main.some((s) => typeof s === "string" && s.toLowerCase().includes(sportLower))) return true;
  const courts = v.courts;
  if (!Array.isArray(courts)) return false;
  for (const c of courts) {
    const sp = c?.sports;
    if (!Array.isArray(sp)) continue;
    if (sp.some((s) => typeof s === "string" && s.toLowerCase().includes(sportLower))) return true;
  }
  return false;
}

router.get("/", async (req, res) => {
  try {
    const { sport, city, search, page = "1", limit = "12" } = req.query as Record<string, string>;
    const pageNum = parseInt(page, 10) || 1;
    const limitNum = parseInt(limit, 10) || 12;
    const offset = (pageNum - 1) * limitNum;

    let conditions = [eq(venuesTable.isActive, true)];

    if (city) {
      conditions.push(ilike(venuesTable.city, `%${city}%`));
    }

    if (search) {
      conditions.push(
        or(
          ilike(venuesTable.name, `%${search}%`),
          ilike(venuesTable.city, `%${search}%`),
          ilike(venuesTable.address, `%${search}%`)
        )!
      );
    }

    let query = db.select().from(venuesTable).where(and(...conditions));

    const allVenues = await query;

    // Filter by sport if provided (since sports is an array column)
    let filtered = allVenues;
    if (sport) {
      const sportLower = sport.toLowerCase();
      filtered = allVenues.filter((v) => venueMatchesSportFilter(v, sportLower));
    }

    const total = filtered.length;
    const venues = filtered.slice(offset, offset + limitNum);

    res.json({
      venues,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    req.log.error(err, "List venues error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/", requireAuth, requireRole("super_admin", "admin", "venue_manager"), async (req: AuthRequest, res) => {
  try {
    const raw = req.body;
    if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
      res.status(400).json({
        error: "Validation error",
        message: "Send a JSON body with Content-Type: application/json",
      });
      return;
    }

    const {
      name,
      description,
      city,
      address,
      sports,
      amenities,
      pricePerHour,
      imageUrl,
      images,
      openTime,
      closeTime,
      isActive,
      ownerId: bodyOwnerId,
      ownerSharePercentage,
      courts: bodyCourts,
    } = raw as Record<string, unknown>;

    const price = parseNonNegativePrice(pricePerHour);
    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof address !== "string" ||
      !address.trim() ||
      price == null
    ) {
      res.status(400).json({
        error: "Validation error",
        message: "name, city, address (non-empty strings) and pricePerHour (non-negative number) are required",
      });
      return;
    }

    const courtsNorm = parseCourts(bodyCourts);

    let sportList: string[] = [];
    if (Array.isArray(sports) && sports.every((s) => typeof s === "string")) {
      sportList = (sports as string[]).map((s) => s.trim()).filter(Boolean);
    }

    const mergedSports = mergeVenueSports(sportList, courtsNorm);
    if (mergedSports.length === 0) {
      res.status(400).json({
        error: "Validation error",
        message: "Add at least one sport on the venue or on a court row",
      });
      return;
    }

    const selfOwnerId = parsePositiveInt(req.user!.userId);
    if (selfOwnerId == null) {
      res.status(401).json({ error: "Unauthorized", message: "Invalid user id in session" });
      return;
    }

    let ownerId = selfOwnerId;
    if ((req.user!.role === "admin" || req.user!.role === "super_admin") && bodyOwnerId !== undefined && bodyOwnerId !== null) {
      const oid = parsePositiveInt(bodyOwnerId);
      if (oid != null) ownerId = oid;
    }

    const ownerShare = ownerSharePercentage === undefined ? 70 : parsePercentage(ownerSharePercentage);
    if (ownerShare == null) {
      res.status(400).json({
        error: "Validation error",
        message: "ownerSharePercentage must be a number between 0 and 100",
      });
      return;
    }

    const amenityList = Array.isArray(amenities)
      ? amenities.filter((a): a is string => typeof a === "string")
      : [];
    const imageList = Array.isArray(images)
      ? images.filter((a): a is string => typeof a === "string")
      : [];

    const [venue] = await db.insert(venuesTable).values({
      name: name.trim(),
      description:
        typeof description === "string" && description.trim() ? description.trim() : null,
      city: city.trim(),
      address: address.trim(),
      sports: mergedSports,
      amenities: amenityList,
      pricePerHour: price,
      imageUrl: typeof imageUrl === "string" && imageUrl.trim() ? imageUrl.trim() : null,
      images: imageList,
      courts: courtsNorm,
      openTime: typeof openTime === "string" && openTime ? openTime : "06:00",
      closeTime: typeof closeTime === "string" && closeTime ? closeTime : "22:00",
      isActive: typeof isActive === "boolean" ? isActive : true,
      ownerId,
      ownerSharePercentage: ownerShare,
    }).returning();

    res.status(201).json(venue);
  } catch (err) {
    req.log.error(err, "Create venue error");
    const dev = process.env.NODE_ENV === "development";
    const message = err instanceof Error ? err.message : String(err);
    res.status(500).json({
      error: "Internal server error",
      ...(dev ? { message, detail: (err as { detail?: string }).detail } : {}),
    });
  }
});

router.get("/:venueId/reviews", async (req, res) => {
  try {
    const venueId = parseInt(String(req.params.venueId), 10);
    const rows = await db
      .select({
        id: venueReviewsTable.id,
        rating: venueReviewsTable.rating,
        comment: venueReviewsTable.comment,
        createdAt: venueReviewsTable.createdAt,
        userId: venueReviewsTable.userId,
        userName: usersTable.name,
      })
      .from(venueReviewsTable)
      .innerJoin(usersTable, eq(venueReviewsTable.userId, usersTable.id))
      .where(eq(venueReviewsTable.venueId, venueId))
      .orderBy(desc(venueReviewsTable.createdAt));

    res.json({
      reviews: rows.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        userName: r.userName,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    req.log.error(err, "List venue reviews error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/:venueId/reviews", requireAuth, async (req: AuthRequest, res) => {
  try {
    const venueId = parseInt(String(req.params.venueId), 10);
    const raw = assertJsonBody(req, res);
    if (!raw) return;
    const rating = raw.rating;
    const comment = raw.comment;

    if (typeof rating !== "number" || rating < 1 || rating > 5) {
      res.status(400).json({ error: "Validation error", message: "rating must be 1–5" });
      return;
    }

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    if (!venue) {
      res.status(404).json({ error: "Venue not found" });
      return;
    }

    const [existingRev] = await db
      .select()
      .from(venueReviewsTable)
      .where(and(eq(venueReviewsTable.venueId, venueId), eq(venueReviewsTable.userId, req.user!.userId)))
      .limit(1);

    const c = typeof comment === "string" ? comment.trim() || null : null;
    if (existingRev) {
      await db
        .update(venueReviewsTable)
        .set({ rating, comment: c })
        .where(eq(venueReviewsTable.id, existingRev.id));
    } else {
      await db.insert(venueReviewsTable).values({
        venueId,
        userId: req.user!.userId,
        rating,
        comment: c,
      });
    }

    const [agg] = await db
      .select({
        avgRating: sql<string>`round(avg(${venueReviewsTable.rating})::numeric, 2)::text`,
        n: count(),
      })
      .from(venueReviewsTable)
      .where(eq(venueReviewsTable.venueId, venueId));

    const avg = parseFloat(agg?.avgRating || "0") || 0;
    const n = Number(agg?.n) || 0;

    await db
      .update(venuesTable)
      .set({ rating: avg, reviewCount: n, updatedAt: new Date() })
      .where(eq(venuesTable.id, venueId));

    res.status(201).json({ ok: true, rating, reviewCount: n, averageRating: avg });
  } catch (err) {
    req.log.error(err, "Create venue review error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:venueId", async (req, res) => {
  try {
    const venueId = parseInt(String(req.params.venueId), 10);
    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);

    if (!venue) {
      res.status(404).json({ error: "Not found", message: "Venue not found" });
      return;
    }

    res.json(venue);
  } catch (err) {
    req.log.error(err, "Get venue error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/:venueId", requireAuth, requireRole("super_admin", "admin", "venue_manager"), async (req: AuthRequest, res) => {
  try {
    const venueId = parseInt(String(req.params.venueId ?? ""), 10);
    const raw = req.body;
    if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
      res.status(400).json({
        error: "Validation error",
        message: "Send a JSON body with Content-Type: application/json",
      });
      return;
    }

    const {
      name,
      description,
      city,
      address,
      sports,
      amenities,
      pricePerHour,
      imageUrl,
      images,
      openTime,
      closeTime,
      isActive,
      ownerSharePercentage,
      courts: bodyCourtsPut,
    } = raw as Record<string, unknown>;

    const [existing] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    if (!existing) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    const uid = Number(req.user!.userId);
    if ((req.user!.role === "venue_manager" || req.user!.role === "cafe_owner") && existing.ownerId !== uid) {
      res.status(403).json({ error: "Forbidden", message: "You can only edit your own venues" });
      return;
    }

    const courtsNext = Object.prototype.hasOwnProperty.call(raw, "courts")
      ? parseCourts(bodyCourtsPut)
      : existing.courts ?? [];

    const baseSports = Array.isArray(sports)
      ? (sports as string[]).map((s) => s.trim()).filter(Boolean)
      : [...(existing.sports || [])];
    const mergedSportsPut = mergeVenueSports(baseSports, courtsNext);
    if (mergedSportsPut.length === 0) {
      res.status(400).json({
        error: "Validation error",
        message: "At least one sport required (venue or courts)",
      });
      return;
    }

    const pricePut =
      pricePerHour !== undefined ? parseNonNegativePrice(pricePerHour) : existing.pricePerHour;
    if (pricePut == null) {
      res.status(400).json({ error: "Validation error", message: "Invalid pricePerHour" });
      return;
    }

    const ownerSharePut =
      ownerSharePercentage !== undefined ? parsePercentage(ownerSharePercentage) : existing.ownerSharePercentage;
    if (ownerSharePut == null) {
      res.status(400).json({ error: "Validation error", message: "Invalid ownerSharePercentage (0-100)" });
      return;
    }

    const [venue] = await db.update(venuesTable)
      .set({
        name: typeof name === "string" ? name : existing.name,
        description: typeof description === "string" ? description : existing.description,
        city: typeof city === "string" ? city : existing.city,
        address: typeof address === "string" ? address : existing.address,
        sports: mergedSportsPut,
        amenities: Array.isArray(amenities) ? (amenities as string[]) : existing.amenities,
        pricePerHour: pricePut,
        imageUrl: typeof imageUrl === "string" ? imageUrl : existing.imageUrl,
        images: Array.isArray(images) ? (images as string[]) : existing.images,
        courts: courtsNext,
        openTime: typeof openTime === "string" && openTime ? openTime : existing.openTime,
        closeTime: typeof closeTime === "string" && closeTime ? closeTime : existing.closeTime,
        isActive: typeof isActive === "boolean" ? isActive : existing.isActive,
        ownerSharePercentage: ownerSharePut,
        updatedAt: new Date(),
      })
      .where(eq(venuesTable.id, venueId))
      .returning();

    if (!venue) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    res.json(venue);
  } catch (err) {
    req.log.error(err, "Update venue error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/:venueId", requireAuth, requireRole("super_admin", "admin"), async (req, res) => {
  try {
    const venueId = parseInt(String(req.params.venueId ?? ""), 10);
    await db.delete(venuesTable).where(eq(venuesTable.id, venueId));
    res.json({ message: "Venue deleted successfully" });
  } catch (err) {
    req.log.error(err, "Delete venue error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:venueId/availability", async (req, res) => {
  try {
    const venueId = parseInt(String(req.params.venueId ?? ""), 10);
    const { date } = req.query as { date?: string };

    if (!date) {
      res.status(400).json({ error: "Validation error", message: "date is required" });
      return;
    }

    const [venue] = await db.select().from(venuesTable).where(eq(venuesTable.id, venueId)).limit(1);
    if (!venue) {
      res.status(404).json({ error: "Not found" });
      return;
    }

    // Get existing bookings for this date
    const existingBookings = await db.select().from(bookingsTable)
      .where(
        and(
          eq(bookingsTable.venueId, venueId),
          eq(bookingsTable.bookingDate, date),
          sql`${bookingsTable.status} NOT IN ('cancelled')`
        )
      );

    // Generate hourly slots
    const openHour = parseInt(venue.openTime.split(":")[0], 10);
    const closeHour = parseInt(venue.closeTime.split(":")[0], 10);

    const slots = [];
    for (let hour = openHour; hour < closeHour; hour++) {
      const startTime = `${String(hour).padStart(2, "0")}:00`;
      const endTime = `${String(hour + 1).padStart(2, "0")}:00`;

      const isBooked = existingBookings.some(b => {
        const bStart = parseInt(b.startTime.split(":")[0], 10);
        const bEnd = parseInt(b.endTime.split(":")[0], 10);
        return hour >= bStart && hour < bEnd;
      });

      slots.push({
        startTime,
        endTime,
        isAvailable: !isBooked,
        price: venue.pricePerHour,
      });
    }

    res.json(slots);
  } catch (err) {
    req.log.error(err, "Get availability error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
