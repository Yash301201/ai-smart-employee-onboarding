import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import {
  loginSchema,
  registerUserSchema,
} from "../validators/requestSchemas.js";
import { env } from "../config/env.js";
import {
  authenticate,
  requireAdmin,
  type AuthRequest,
} from "../middleware/auth.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const authRouter = Router();
authRouter.get("/demo-accounts", (_request, response) => {
  if (!env.DEMO_ACCOUNTS_ENABLED) {
    response.json({ enabled: false, accounts: [] });
    return;
  }
  response.json({
    enabled: true,
    accounts: [
      {
        role: "admin",
        label: "Admin demo",
        email: env.DEMO_ADMIN_EMAIL,
        password: env.DEMO_ADMIN_PASSWORD,
      },
      {
        role: "employee",
        label: "Employee demo",
        email: env.DEMO_EMPLOYEE_EMAIL,
        password: env.DEMO_EMPLOYEE_PASSWORD,
      },
    ],
  });
});
const publicUser = (user: {
  _id: unknown;
  name: string;
  email: string;
  role: string;
}) => ({
  id: String(user._id),
  name: user.name,
  email: user.email,
  role: user.role,
});
function issueToken(user: {
  _id: unknown;
  name: string;
  email: string;
  role: string;
}) {
  const token = jwt.sign(
    { id: String(user._id), role: user.role, email: user.email },
    env.JWT_SECRET,
    { expiresIn: "12h" },
  );
  return { accessToken: token, user: publicUser(user) };
}

authRouter.post(
  "/register",
  asyncHandler(async (request, response) => {
    const parsed = registerUserSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        message:
          parsed.error.issues[0]?.message ?? "Invalid registration details.",
      });
      return;
    }
    const data = parsed.data;
    if (data.role === "admin") {
      const adminExists = await User.exists({ role: "admin" });
      if (
        adminExists ||
        !env.ADMIN_SETUP_KEY ||
        data.adminSetupKey !== env.ADMIN_SETUP_KEY
      ) {
        response.status(403).json({
          message:
            "Admin setup key is missing or invalid. Ask an existing administrator to create your account.",
        });
        return;
      }
    }
    if (await User.exists({ email: data.email.toLowerCase() })) {
      response
        .status(409)
        .json({ message: "An account with this email already exists." });
      return;
    }
    const user = await User.create({
      name: data.name,
      email: data.email.toLowerCase(),
      passwordHash: await bcrypt.hash(data.password, 12),
      role: data.role,
    });
    response.status(201).json(issueToken(user));
  }),
);

authRouter.post(
  "/login",
  asyncHandler(async (request, response) => {
    const parsed = loginSchema.safeParse(request.body);
    if (!parsed.success) {
      response
        .status(400)
        .json({ message: "Enter a valid email and password." });
      return;
    }
    const user = await User.findOne({
      email: parsed.data.email.toLowerCase(),
    }).select("+passwordHash");
    if (
      !user ||
      !(await bcrypt.compare(parsed.data.password, user.passwordHash))
    ) {
      response.status(401).json({ message: "Email or password is incorrect." });
      return;
    }
    response.json(issueToken(user));
  }),
);

authRouter.get(
  "/me",
  authenticate,
  asyncHandler(async (request, response) => {
    const user = await User.findById((request as AuthRequest).user?.id);
    if (!user) {
      response.status(404).json({ message: "Account not found." });
      return;
    }
    response.json({ user: publicUser(user) });
  }),
);

authRouter.get(
  "/users",
  authenticate,
  requireAdmin,
  asyncHandler(async (_request, response) => {
    const users = await User.find({ role: "employee" })
      .select("name email role createdAt")
      .sort({ name: 1 })
      .lean();
    response.json({ users: users.map(publicUser) });
  }),
);
