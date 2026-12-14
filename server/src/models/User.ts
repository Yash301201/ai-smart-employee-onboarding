import { model, Schema } from "mongoose";

export interface UserDocument {
  name: string;
  email: string;
  passwordHash: string;
  role: "admin" | "employee";
  isDemo?: boolean;
  createdAt: Date;
}

const userSchema = new Schema<UserDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["admin", "employee"],
      required: true,
      default: "employee",
    },
    isDemo: { type: Boolean, default: false, select: false },
  },
  { timestamps: true },
);

export const User = model<UserDocument>("User", userSchema);
