import { Router, type IRouter } from "express";
import { HealthCheckResponse } from "@workspace/api-zod";
import { pool } from "@workspace/db";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  try {
    await pool.query("select 1");
    const data = HealthCheckResponse.parse({ status: "ok" });
    res.json({ ...data, database: "ok" });
  } catch (err) {
    res.status(503).json({
      status: "error",
      database: "unavailable",
      message: err instanceof Error ? err.message : "unknown error",
    });
  }
});

export default router;
