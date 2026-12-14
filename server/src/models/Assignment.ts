import { model, Schema, Types } from "mongoose";

const assignedTaskSchema = new Schema(
  {
    sourceTaskId: { type: Types.ObjectId },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    dueDate: { type: Date },
    status: {
      type: String,
      enum: ["todo", "in_progress", "done"],
      default: "todo",
    },
    completedAt: { type: Date },
  },
  { _id: true },
);

const assignmentSchema = new Schema(
  {
    plan: { type: Types.ObjectId, ref: "OnboardingPlan", required: true },
    employee: { type: Types.ObjectId, ref: "User", required: true },
    assignedBy: { type: Types.ObjectId, ref: "User", required: true },
    tasks: { type: [assignedTaskSchema], default: [] },
    status: { type: String, enum: ["active", "completed"], default: "active" },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);
assignmentSchema.index({ employee: 1, createdAt: -1 });
export const Assignment = model("Assignment", assignmentSchema);
