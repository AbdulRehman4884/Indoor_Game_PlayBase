import { db } from "@workspace/db";
import { sportsTable, venuesTable, usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

async function seed() {
  console.log("Seeding database...");

  // Seed sports
  await db.delete(sportsTable);
  const sports = await db.insert(sportsTable).values([
    { name: "Cricket", nameUr: "کرکٹ", icon: "🏏" },
    { name: "Football", nameUr: "فٹ بال", icon: "⚽" },
    { name: "Badminton", nameUr: "بیڈمنٹن", icon: "🏸" },
    { name: "Table Tennis", nameUr: "ٹیبل ٹینس", icon: "🏓" },
    { name: "Basketball", nameUr: "باسکٹ بال", icon: "🏀" },
    { name: "Tennis", nameUr: "ٹینس", icon: "🎾" },
    { name: "Squash", nameUr: "اسکواش", icon: "🎯" },
    { name: "Snooker", nameUr: "سنوکر", icon: "🎱" },
    { name: "Padel", nameUr: "پیڈل", icon: "🟩" },
  ]).returning();
  console.log(`✓ Seeded ${sports.length} sports`);

  // Seed admin user
  const adminHash = await bcrypt.hash("admin123", 10);
  const superAdminHash = await bcrypt.hash("superadmin123", 10);
  const playerHash = await bcrypt.hash("player123", 10);

  const existingAdmin = await db.select().from(usersTable);
  if (existingAdmin.length === 0) {
    await db.insert(usersTable).values([
      {
        name: "Super Admin",
        email: "superadmin@indoorgames.pk",
        passwordHash: superAdminHash,
        role: "super_admin",
        language: "en",
        phone: "+92-300-1111111",
      },
      {
        name: "Admin User",
        email: "admin@indoorgames.pk",
        passwordHash: adminHash,
        role: "admin",
        language: "en",
        phone: "+92-300-0000000",
      },
      {
        name: "Ali Khan",
        email: "ali@example.com",
        passwordHash: playerHash,
        role: "player",
        language: "ur",
        phone: "+92-300-1234567",
      },
      {
        name: "Sarah Ahmed",
        email: "sarah@example.com",
        passwordHash: playerHash,
        role: "venue_manager",
        language: "en",
        phone: "+92-300-7654321",
      },
    ]);
    console.log("✓ Seeded 5 users");
  } else {
    console.log("✓ Users already exist, skipping");
  }

  const [sarahUser] = await db.select().from(usersTable).where(eq(usersTable.email, "sarah@example.com")).limit(1);
  const managerOwnerId = sarahUser?.id ?? null;

  // Seed venues
  await db.delete(venuesTable);
  const venues = await db.insert(venuesTable).values([
    {
      name: "Karachi Sports Complex",
      description: "Premium indoor sports facility in the heart of Karachi with state-of-the-art courts and equipment.",
      city: "Karachi",
      address: "Stadium Road, Gulshan-e-Iqbal, Karachi",
      sports: ["Cricket", "Badminton", "Table Tennis", "Squash"],
      amenities: ["Air Conditioning", "Parking", "Changing Rooms", "Cafeteria", "WiFi"],
      pricePerHour: 2500,
      imageUrl: "/images/hero-bg.png",
      images: ["/images/hero-bg.png"],
      courts: [
        { name: "Indoor cricket arena", sports: ["cricket"], pricePerHour: 3500 },
        { name: "Racket hall", sports: ["badminton", "table tennis", "squash"], pricePerHour: null },
      ],
      rating: 4.8,
      reviewCount: 124,
      isActive: true,
      openTime: "06:00",
      closeTime: "22:00",
      ownerId: managerOwnerId,
      ownerSharePercentage: 70,
    },
    {
      name: "Lahore Game Zone",
      description: "Modern sports venue with multiple indoor courts for football, badminton, and table tennis.",
      city: "Lahore",
      address: "Liberty Market, Gulberg III, Lahore",
      sports: ["Football", "Badminton", "Basketball", "Tennis"],
      amenities: ["Air Conditioning", "Parking", "Changing Rooms", "Pro Shop"],
      pricePerHour: 2000,
      imageUrl: "/images/hero-bg.png",
      images: ["/images/hero-bg.png"],
      courts: [],
      rating: 4.6,
      reviewCount: 89,
      isActive: true,
      openTime: "07:00",
      closeTime: "23:00",
      ownerId: managerOwnerId,
      ownerSharePercentage: 72,
    },
    {
      name: "Islamabad Indoor Arena",
      description: "Top-class sports arena offering a wide variety of indoor games in a comfortable environment.",
      city: "Islamabad",
      address: "Blue Area, F-6 Sector, Islamabad",
      sports: ["Squash", "Tennis", "Badminton", "Table Tennis"],
      amenities: ["Air Conditioning", "Parking", "Lounge", "Changing Rooms", "Cafeteria"],
      pricePerHour: 3000,
      imageUrl: "/images/hero-bg.png",
      images: ["/images/hero-bg.png"],
      courts: [],
      rating: 4.9,
      reviewCount: 201,
      isActive: true,
      openTime: "06:00",
      closeTime: "22:00",
      ownerSharePercentage: 68,
    },
    {
      name: "Peshawar Sports Hub",
      description: "Affordable and well-equipped indoor sports facility for cricket and other games.",
      city: "Peshawar",
      address: "University Road, Phase 4, Peshawar",
      sports: ["Cricket", "Football", "Badminton"],
      amenities: ["Parking", "Changing Rooms"],
      pricePerHour: 1500,
      imageUrl: "/images/hero-bg.png",
      images: ["/images/hero-bg.png"],
      courts: [],
      rating: 4.3,
      reviewCount: 45,
      isActive: true,
      openTime: "08:00",
      closeTime: "20:00",
      ownerSharePercentage: 65,
    },
    {
      name: "Snooker Club Elite",
      description: "Premium snooker and billiards club with professional tables in an upscale setting.",
      city: "Karachi",
      address: "Clifton Block 4, Karachi",
      sports: ["Snooker"],
      amenities: ["Air Conditioning", "Beverages", "Lounge", "WiFi"],
      pricePerHour: 1200,
      imageUrl: "/images/hero-bg.png",
      images: ["/images/hero-bg.png"],
      courts: [],
      rating: 4.7,
      reviewCount: 67,
      isActive: true,
      openTime: "12:00",
      closeTime: "02:00",
      ownerSharePercentage: 60,
    },
    {
      name: "Champions Badminton Academy",
      description: "Dedicated badminton courts with professional coaching available.",
      city: "Lahore",
      address: "DHA Phase 6, Lahore",
      sports: ["Badminton"],
      amenities: ["Air Conditioning", "Coaching", "Equipment Rental", "Parking"],
      pricePerHour: 1800,
      imageUrl: "/images/hero-bg.png",
      images: ["/images/hero-bg.png"],
      courts: [],
      rating: 4.5,
      reviewCount: 112,
      isActive: true,
      openTime: "06:00",
      closeTime: "22:00",
      ownerSharePercentage: 66,
    },
  ]).returning();
  console.log(`✓ Seeded ${venues.length} venues`);

  console.log("\nSeed completed! Test accounts:");
  console.log("  Admin:   admin@indoorgames.pk / admin123");
  console.log("  Super:   superadmin@indoorgames.pk / superadmin123");
  console.log("  Player:  ali@example.com / player123");
  console.log("  Manager: sarah@example.com / player123");
}

seed().catch(console.error).finally(() => process.exit(0));
