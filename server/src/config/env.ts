import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: new URL("../../.env", import.meta.url) });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(8000),
  MONGODB_URI: z
    .string()
    .min(1)
    .default("mongodb://127.0.0.1:27017/ai-smart-employee-onboarding"),
  CLIENT_ORIGIN: z.string().url().default("http://127.0.0.1:5173"),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters."),
  ADMIN_SETUP_KEY: z.string().min(16).optional(),
  GEMINI_API_KEY: z.string().optional().default(""),
  GEMINI_MODEL: z.string().default("gemini-3.8-flash"),
  DEMO_ACCOUNTS_ENABLED: z
    .enum(["true", "false"])
    .default("false")
    .transform((value) => value === "true"),
  DEMO_ADMIN_EMAIL: z.string().email().default("admin.demo@example.com"),
  DEMO_ADMIN_PASSWORD: z.string().min(12).default("SproutAdmin2026!"),
  DEMO_EMPLOYEE_EMAIL: z.string().email().default("employee.demo@example.com"),
  DEMO_EMPLOYEE_PASSWORD: z.string().min(12).default("SproutEmployee2026!"),
});

export const env = envSchema.parse(process.env);
