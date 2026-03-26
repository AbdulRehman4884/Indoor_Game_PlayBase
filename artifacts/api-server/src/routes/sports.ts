import { Router } from "express";
import { db } from "@workspace/db";
import { sportsTable } from "@workspace/db/schema";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const sports = await db.select().from(sportsTable);
    res.json(sports);
  } catch (err) {
    req.log.error(err, "List sports error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
