import { Router } from "express";
import { Types } from "mongoose";
import {
  authenticate,
  requireAdmin,
  type AuthRequest,
} from "../middleware/auth.js";
import { Assignment } from "../models/Assignment.js";
import { OnboardingPlan } from "../models/OnboardingPlan.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  assignmentSchema,
  onboardingPlanSchema,
  taskUpdateSchema,
} from "../validators/requestSchemas.js";

export const onboardingRouter = Router();
onboardingRouter.use(authenticate);

onboardingRouter.get(
  "/plans",
  asyncHandler(async (request, response) => {
    const user = (request as AuthRequest).user!;
    const filter =
      user.role === "admin"
        ? {}
        : {
            _id: {
              $in: await Assignment.distinct("plan", { employee: user.id }),
            },
          };
    const plans = await OnboardingPlan.find(filter)
      .sort({ updatedAt: -1 })
      .lean();
    response.json({ plans });
  }),
);

onboardingRouter.post(
  "/plans",
  requireAdmin,
  asyncHandler(async (request, response) => {
    const parsed = onboardingPlanSchema.safeParse(request.body);
    if (!parsed.success) {
      response
        .status(400)
        .json({
          message: parsed.error.issues[0]?.message ?? "Check the plan details.",
        });
      return;
    }
    const plan = await OnboardingPlan.create({
      ...parsed.data,
      createdBy: (request as AuthRequest).user!.id,
    });
    response.status(201).json({ plan });
  }),
);

onboardingRouter.post(
  "/plans/:planId/assign",
  requireAdmin,
  asyncHandler(async (request, response) => {
    const parsed = assignmentSchema.safeParse(request.body);
    const planId = String(request.params.planId);
    if (!parsed.success || !Types.ObjectId.isValid(planId)) {
      response
        .status(400)
        .json({
          message: "Provide a valid employee email and onboarding plan.",
        });
      return;
    }
    const [plan, employee] = await Promise.all([
      OnboardingPlan.findById(planId),
      User.findOne({
        email: parsed.data.employeeEmail.toLowerCase(),
        role: "employee",
      }),
    ]);
    if (!plan) {
      response.status(404).json({ message: "Onboarding plan not found." });
      return;
    }
    if (!employee) {
      response
        .status(404)
        .json({
          message:
            "No employee account found for that email. Ask them to register first.",
        });
      return;
    }
    const start = new Date();
    const tasks = plan.tasks.map(
      (task: {
        _id: Types.ObjectId;
        title: string;
        description: string;
        dayOffset: number;
      }) => ({
        sourceTaskId: task._id,
        title: task.title,
        description: task.description,
        dueDate: new Date(start.getTime() + task.dayOffset * 86400000),
        status: "todo",
      }),
    );
    const assignment = await Assignment.create({
      plan: plan._id,
      employee: employee._id,
      assignedBy: (request as AuthRequest).user!.id,
      tasks,
    });
    response.status(201).json({ assignment });
  }),
);

onboardingRouter.get(
  "/me",
  asyncHandler(async (request, response) => {
    const user = (request as AuthRequest).user!;
    const assignments = await Assignment.find(
      user.role === "admin" ? {} : { employee: user.id },
    )
      .populate("employee", "name email")
      .populate("plan", "title description")
      .sort({ createdAt: -1 })
      .lean();
    response.json({ assignments });
  }),
);

onboardingRouter.patch(
  "/assignments/:assignmentId/tasks/:taskId",
  asyncHandler(async (request, response) => {
    const user = (request as AuthRequest).user!;
    const parsed = taskUpdateSchema.safeParse(request.body);
    const assignmentId = String(request.params.assignmentId);
    const taskId = String(request.params.taskId);
    if (
      !parsed.success ||
      !Types.ObjectId.isValid(assignmentId) ||
      !Types.ObjectId.isValid(taskId)
    ) {
      response.status(400).json({ message: "Invalid task update." });
      return;
    }
    const assignment = await Assignment.findById(assignmentId);
    if (!assignment) {
      response
        .status(404)
        .json({ message: "Onboarding assignment not found." });
      return;
    }
    if (user.role !== "admin" && String(assignment.employee) !== user.id) {
      response
        .status(403)
        .json({ message: "You can only update your own onboarding tasks." });
      return;
    }
    const task = assignment.tasks.id(taskId);
    if (!task) {
      response.status(404).json({ message: "Task not found." });
      return;
    }
    task.status = parsed.data.status;
    task.completedAt = parsed.data.status === "done" ? new Date() : undefined;
    assignment.status =
      assignment.tasks.length > 0 &&
      assignment.tasks.every((item) => item.status === "done")
        ? "completed"
        : "active";
    await assignment.save();
    response.json({ assignment });
  }),
);
