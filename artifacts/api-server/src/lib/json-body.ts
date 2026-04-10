import type { Request, Response } from "express";

/** Ensures `express.json()` produced an object. Returns `false` after sending 400. */
export function assertJsonBody(req: Request, res: Response): Record<string, unknown> | false {
  const raw = req.body;
  if (raw == null || typeof raw !== "object" || Array.isArray(raw)) {
    res.status(400).json({
      error: "Validation error",
      message: "JSON body required (Content-Type: application/json)",
    });
    return false;
  }
  return raw as Record<string, unknown>;
}
