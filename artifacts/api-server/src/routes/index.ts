import { Router } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import sportsRouter from "./sports.js";
import venuesRouter from "./venues.js";
import bookingsRouter from "./bookings.js";
import paymentsRouter from "./payments.js";
import adminRouter from "./admin.js";
import clubsRouter from "./clubs.js";
import tournamentsRouter from "./tournaments.js";
import communityRouter from "./community.js";
import venueManagerRouter from "./venue-manager.js";
import notificationsRouter from "./notifications.js";
import cafeRouter from "./cafe.js";

const router = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/sports", sportsRouter);
router.use("/venues", venuesRouter);
router.use("/bookings", bookingsRouter);
router.use("/payments", paymentsRouter);
router.use("/admin", adminRouter);
router.use("/clubs", clubsRouter);
router.use("/tournaments", tournamentsRouter);
router.use("/community", communityRouter);
router.use("/venue-manager", venueManagerRouter);
router.use("/cafe", cafeRouter);
router.use("/notifications", notificationsRouter);

export default router;
