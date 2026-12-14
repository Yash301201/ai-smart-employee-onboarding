import { model, Schema, Types } from "mongoose";

const onboardingDocumentSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 140 },
  originalName: { type: String, required: true },
  storageName: { type: String, required: true, unique: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  textContent: { type: String, default: "" },
  documentType: { type: String, enum: ["resource", "employee_submission"], default: "resource", index: true },
  reviewStatus: { type: String, enum: ["pending", "approved", "needs_changes"], default: "pending" },
  uploadedBy: { type: Types.ObjectId, ref: "User", required: true },
  createdAt: { type: Date, default: Date.now },
});
export const OnboardingDocument = model(
  "OnboardingDocument",
  onboardingDocumentSchema,
);
