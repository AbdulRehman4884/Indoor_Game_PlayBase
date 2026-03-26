import { Router } from "express";
import { db } from "@workspace/db";
import { venuesTable, bookingsTable } from "@workspace/db/schema";
import { eq, ilike, sql, and, or } from "drizzle-orm";
import { requireAuth, requireRole, type AuthRequest } from "../lib/auth.js";

const router = Router();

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
      filtered = allVenues.filter(v =>
        v.sports.some(s => s.toLowerCase().includes(sport.toLowerCase()))
      );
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

router.post("/", requireAuth, requireRole("admin", "venue_manager"), async (req: AuthRequest, res) => {
  try {
    const { name, description, city, address, sports, amenities, pricePerHour, imageUrl, images, openTime, closeTime, isActive } = req.body;

    const [venue] = await db.insert(venuesTable).values({
      name,
      description,
      city,
      address,
      sports: sports || [],
      amenities: amenities || [],
      pricePerHour,
      imageUrl,
      images: images || [],
      openTime: openTime || "06:00",
      closeTime: closeTime || "22:00",
      isActive: isActive !== undefined ? isActive : true,
      ownerId: req.user!.userId,
    }).returning();

    res.status(201).json(venue);
  } catch (err) {
    req.log.error(err, "Create venue error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:venueId", async (req, res) => {
  try {
    const venueId = parseInt(req.params.venueId, 10);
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

router.put("/:venueId", requireAuth, requireRole("admin", "venue_manager"), async (req: AuthRequest, res) => {
  try {
    const venueId = parseInt(req.params.venueId, 10);
    const { name, description, city, address, sports, amenities, pricePerHour, imageUrl, images, openTime, closeTime, isActive } = req.body;

    const [venue] = await db.update(venuesTable)
      .set({
        name,
        description,
        city,
        address,
        sports: sports || [],
        amenities: amenities || [],
        pricePerHour,
        imageUrl,
        images: images || [],
        openTime,
        closeTime,
        isActive,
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

router.delete("/:venueId", requireAuth, requireRole("admin"), async (req, res) => {
  try {
    const venueId = parseInt(req.params.venueId, 10);
    await db.delete(venuesTable).where(eq(venuesTable.id, venueId));
    res.json({ message: "Venue deleted successfully" });
  } catch (err) {
    req.log.error(err, "Delete venue error");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/:venueId/availability", async (req, res) => {
  try {
    const venueId = parseInt(req.params.venueId, 10);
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
