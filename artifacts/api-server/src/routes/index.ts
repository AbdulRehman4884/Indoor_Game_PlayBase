import { Router } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import sportsRouter from "./sports.js";
import venuesRouter from "./venues.js";
import bookingsRouter from "./bookings.js";
import paymentsRouter from "./payments.js";
import adminRouter from "./admin.js";

const router = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/sports", sportsRouter);
router.use("/venues", venuesRouter);
router.use("/bookings", bookingsRouter);
router.use("/payments", paymentsRouter);
router.use("/admin", adminRouter);

export default router;
