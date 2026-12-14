import type { Request, Response } from "express";
import { isDatabaseConnected } from "../config/database.js";

export function healthController(_request: Request, response: Response): void {
  const database = isDatabaseConnected() ? "connected" : "disconnected";
  response.status(database === "connected" ? 200 : 503).json({
    status: database === "connected" ? "ok" : "not_ready",
    service: "employee-onboarding-api",
    database,
  });
}
