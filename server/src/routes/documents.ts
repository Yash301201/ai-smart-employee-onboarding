import { Router } from "express";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink } from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { z } from "zod";
import {
  authenticate,
  requireAdmin,
  type AuthRequest,
} from "../middleware/auth.js";
import { OnboardingDocument } from "../models/OnboardingDocument.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const documentsRouter = Router();
documentsRouter.use(authenticate);
const storageDirectory = path.resolve(process.cwd(), "storage", "documents");
await mkdir(storageDirectory, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: storageDirectory,
    filename: (_req, file, callback) =>
      callback(
        null,
        randomUUID() + path.extname(file.originalname).toLowerCase(),
      ),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) =>
    callback(
      null,
      [".txt", ".md"].includes(path.extname(file.originalname).toLowerCase()),
    ),
});
const employeeUpload = multer({
  storage: multer.diskStorage({
    destination: storageDirectory,
    filename: (_req, file, callback) => callback(null, randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => callback(null, [".pdf", ".doc", ".docx", ".png", ".jpg", ".jpeg", ".txt"].includes(path.extname(file.originalname).toLowerCase())),
});

documentsRouter.get(
  "/",
  asyncHandler(async (_request, response) => {
    const auth = (_request as AuthRequest).user!;
    const filter = auth.role === "admin" ? {} : { $or: [{ documentType: "resource" }, { documentType: "employee_submission", uploadedBy: auth.id }] } as any;
    const documents = await OnboardingDocument.find(filter)
      .select("-textContent -storageName")
      .populate("uploadedBy", "name")
      .sort({ createdAt: -1 })
      .lean();
    response.json({ documents });
  }),
);

documentsRouter.post(
  "/",
  requireAdmin,
  upload.single("file"),
  asyncHandler(async (request, response) => {
    if (!request.file) {
      response
        .status(400)
        .json({ message: "Choose a .txt or .md file (maximum 5 MB)." });
      return;
    }
    const parsed = z
      .object({ title: z.string().trim().min(2).max(140) })
      .safeParse(request.body);
    if (!parsed.success) {
      await unlink(request.file.path);
      response.status(400).json({ message: "Enter a document title." });
      return;
    }
    const textContent = (await readFile(request.file.path, "utf8")).slice(
      0,
      50000,
    );
    const document = await OnboardingDocument.create({
      title: parsed.data.title,
      originalName: path.basename(request.file.originalname),
      storageName: request.file.filename,
      mimeType: "text/plain",
      size: request.file.size,
      textContent,
      uploadedBy: (request as AuthRequest).user!.id,
      documentType: "resource",
      reviewStatus: "approved",
    });
    response.status(201).json({
      document: {
        id: document.id,
        title: document.title,
        originalName: document.originalName,
        size: document.size,
        createdAt: document.createdAt,
      },
    });
  }),
);

documentsRouter.get(
  "/:documentId/download",
  asyncHandler(async (request, response) => {
    const document = await OnboardingDocument.findById(
      request.params.documentId,
    );
    if (!document) {
      response.status(404).json({ message: "Document not found." });
      return;
    }
    const user = (request as AuthRequest).user!;
    if (document.documentType === "employee_submission" && user.role !== "admin" && String(document.uploadedBy) !== user.id) {
      response.status(403).json({ message: "You can only access your own submitted documents." });
      return;
    }
    const filePath = path.join(
      storageDirectory,
      path.basename(document.storageName),
    );
    response.download(filePath, document.originalName);
  }),
);

documentsRouter.post("/mine", (request, response, next) => {
  if ((request as AuthRequest).user?.role !== "employee") {
    response.status(403).json({ message: "Only employees can submit onboarding documents." });
    return;
  }
  next();
}, employeeUpload.single("file"), asyncHandler(async (request, response) => {
  if (!request.file) {
    response.status(400).json({ message: "Choose a PDF, Word document, image, or text file (maximum 10 MB)." });
    return;
  }
  const parsed = z.object({ title: z.string().trim().min(2).max(140) }).safeParse(request.body);
  if (!parsed.success) {
    await unlink(request.file.path);
    response.status(400).json({ message: "Enter a document title." });
    return;
  }
  const textContent = path.extname(request.file.originalname).toLowerCase() === ".txt" ? (await readFile(request.file.path, "utf8")).slice(0, 50000) : "";
  const document = await OnboardingDocument.create({
    title: parsed.data.title,
    originalName: path.basename(request.file.originalname),
    storageName: request.file.filename,
    mimeType: request.file.mimetype,
    size: request.file.size,
    textContent,
    uploadedBy: (request as AuthRequest).user!.id,
    documentType: "employee_submission",
    reviewStatus: "pending",
  });
  response.status(201).json({ document: { id: document.id, title: document.title, reviewStatus: document.reviewStatus } });
}));

documentsRouter.patch("/:documentId/review", requireAdmin, asyncHandler(async (request, response) => {
  const parsed = z.object({ status: z.enum(["approved", "needs_changes"]) }).safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ message: "Choose approved or needs_changes." });
    return;
  }
  const document = await OnboardingDocument.findOneAndUpdate({ _id: request.params.documentId, documentType: "employee_submission" }, { reviewStatus: parsed.data.status }, { new: true });
  if (!document) {
    response.status(404).json({ message: "Employee submission not found." });
    return;
  }
  response.json({ document: { id: document.id, reviewStatus: document.reviewStatus } });
}));

documentsRouter.delete("/:documentId", asyncHandler(async (request, response) => {
  const user = (request as AuthRequest).user!;
  const document = await OnboardingDocument.findById(request.params.documentId);
  if (!document || document.documentType !== "employee_submission") {
    response.status(404).json({ message: "Employee submission not found." });
    return;
  }
  if (user.role !== "admin" && String(document.uploadedBy) !== user.id) {
    response.status(403).json({ message: "You can only delete your own submission." });
    return;
  }
  if (user.role !== "admin" && document.reviewStatus === "approved") {
    response.status(409).json({ message: "Approved documents cannot be deleted. Ask your administrator to reopen the submission." });
    return;
  }
  await document.deleteOne();
  await unlink(path.join(storageDirectory, path.basename(document.storageName))).catch(() => undefined);
  response.json({ deleted: true });
}));

documentsRouter.put("/:documentId/replace", employeeUpload.single("file"), asyncHandler(async (request, response) => {
  const user = (request as AuthRequest).user!;
  const document = await OnboardingDocument.findOne({ _id: request.params.documentId, documentType: "employee_submission", uploadedBy: user.id });
  if (!document || document.reviewStatus === "approved") {
    if (request.file) await unlink(request.file.path).catch(() => undefined);
    response.status(document ? 409 : 404).json({ message: document ? "Approved documents cannot be replaced. Ask your administrator to reopen the submission." : "Your submission was not found." });
    return;
  }
  if (!request.file) {
    response.status(400).json({ message: "Choose a replacement file." });
    return;
  }
  const oldPath = path.join(storageDirectory, path.basename(document.storageName));
  document.originalName = path.basename(request.file.originalname);
  document.storageName = request.file.filename;
  document.mimeType = request.file.mimetype;
  document.size = request.file.size;
  document.textContent = path.extname(request.file.originalname).toLowerCase() === ".txt" ? (await readFile(request.file.path, "utf8")).slice(0, 50000) : "";
  document.reviewStatus = "pending";
  await document.save();
  await unlink(oldPath).catch(() => undefined);
  response.json({ document: { id: document.id, reviewStatus: document.reviewStatus } });
}));
