import { z } from "zod";

export const registerUserSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().email().max(254),
  password: z.string().min(8).max(100),
  role: z.enum(["admin", "employee"]).default("employee"),
  adminSetupKey: z.string().optional(),
});
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export const onboardingPlanSchema = z.object({
  title: z.string().trim().min(3).max(140),
  description: z.string().max(3000).default(""),
  tasks: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(140),
        description: z.string().max(2000).default(""),
        dayOffset: z.number().int().min(0).max(365).default(0),
      }),
    )
    .min(1)
    .max(40),
});
export const assignmentSchema = z.object({ employeeEmail: z.string().email() });
export const taskUpdateSchema = z.object({
  status: z.enum(["todo", "in_progress", "done"]),
});
export const assistantQuestionSchema = z.object({
  question: z.string().trim().min(3).max(1500),
});
