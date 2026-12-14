import { model, Schema, Types } from "mongoose";

const planTaskSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, default: "", maxlength: 2000 },
    dayOffset: { type: Number, min: 0, max: 365, default: 0 },
  },
  { _id: true },
);

const onboardingPlanSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  description: { type: String, default: "", maxlength: 3000 },
  tasks: { type: [planTaskSchema], default: [] },
  createdBy: { type: Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

export const OnboardingPlan = model("OnboardingPlan", onboardingPlanSchema);
