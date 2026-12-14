import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export interface AuthRequest extends Request {
  user?: { id: string; role: "admin" | "employee"; email: string };
}

export function authenticate(
  request: AuthRequest,
  response: Response,
  next: NextFunction,
): void {
  const header = request.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : undefined;
  if (!token) {
    response.status(401).json({ message: "Sign in to continue." });
    return;
  }
  try {
    request.user = jwt.verify(token, env.JWT_SECRET) as AuthRequest["user"];
    if (!request.user?.id || !request.user.role)
      throw new Error("Invalid token payload");
    next();
  } catch {
    response
      .status(401)
      .json({ message: "Your session is invalid or expired. Sign in again." });
  }
}

export function requireAdmin(
  request: AuthRequest,
  response: Response,
  next: NextFunction,
): void {
  if (request.user?.role !== "admin") {
    response.status(403).json({ message: "Administrator access is required." });
    return;
  }
  next();
}
