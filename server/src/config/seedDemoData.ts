import bcrypt from "bcryptjs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { env } from "./env.js";
import { Assignment } from "../models/Assignment.js";
import { OnboardingDocument } from "../models/OnboardingDocument.js";
import { OnboardingPlan } from "../models/OnboardingPlan.js";
import { User } from "../models/User.js";

const demoDocumentTitle = "Welcome to Sprout";
const handbookTitle = "Sprout Team Handbook";
const demoPlanTitle = "Your first week at Sprout";
const demoDocumentText = `# Welcome to Sprout\n\nWelcome to the team!\n\n## Your first week\n\n- Meet your manager and teammates.\n- Set up your workspace and development tools.\n- Read the team handbook and security guidelines.\n- Ask your manager or People Operations if you need help.\n\n## Team support\n\nYour manager can help with role expectations and your first projects. People Operations can answer questions about company policies and benefits. When in doubt, ask rather than guess.\n`;
const handbookText = `# Sprout Team Handbook\n\n## People and support\nYour manager is your first contact for role goals, feedback, and team questions. People Operations can answer questions about company processes, benefits, and required forms.\n\n## Getting started\n- Set up only the accounts and tools requested by your manager.\n- Use multi-factor authentication wherever it is available.\n- Store work files in company-approved locations.\n- Report access or equipment problems to your manager or IT support.\n\n## Working together\nKeep your calendar and project updates current. Ask for clarification when a task or policy is unclear. Share sensitive employee or customer information only with people who need it for work.\n\nThis sample handbook is demo content. Replace it with your organization's approved policies before real employee use.\n`;

export async function seedDemoData(): Promise<void> {
  if (!env.DEMO_ACCOUNTS_ENABLED) return;

  const [adminPasswordHash, employeePasswordHash] = await Promise.all([
    bcrypt.hash(env.DEMO_ADMIN_PASSWORD, 12),
    bcrypt.hash(env.DEMO_EMPLOYEE_PASSWORD, 12),
  ]);
  const admin = await User.findOneAndUpdate(
    { email: env.DEMO_ADMIN_EMAIL.toLowerCase() },
    {
      $set: {
        name: "Sprout Demo Admin",
        email: env.DEMO_ADMIN_EMAIL.toLowerCase(),
        passwordHash: adminPasswordHash,
        role: "admin",
        isDemo: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  const employee = await User.findOneAndUpdate(
    { email: env.DEMO_EMPLOYEE_EMAIL.toLowerCase() },
    {
      $set: {
        name: "Sprout Demo Employee",
        email: env.DEMO_EMPLOYEE_EMAIL.toLowerCase(),
        passwordHash: employeePasswordHash,
        role: "employee",
        isDemo: true,
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const plan = await OnboardingPlan.findOneAndUpdate(
    { title: demoPlanTitle, createdBy: admin._id },
    {
      $setOnInsert: {
        title: demoPlanTitle,
        description:
          "A friendly guided path through your first days with the team.",
        createdBy: admin._id,
        tasks: [
          {
            title: "Meet your manager",
            description: "Talk through your first month and ask any questions.",
            dayOffset: 0,
          },
          {
            title: "Set up your workspace",
            description: "Get access to the tools you need for your role.",
            dayOffset: 1,
          },
          {
            title: "Read the team handbook",
            description:
              "Review team practices and the welcome guide in Documents.",
            dayOffset: 2,
          },
          {
            title: "Meet your onboarding buddy",
            description:
              "Connect with a teammate who can help you get settled.",
            dayOffset: 3,
          },
        ],
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  await Assignment.findOneAndUpdate(
    { plan: plan._id, employee: employee._id },
    {
      $setOnInsert: {
        plan: plan._id,
        employee: employee._id,
        assignedBy: admin._id,
        tasks: plan.tasks.map(
          (
            task: {
              _id: unknown;
              title: string;
              description: string;
              dayOffset: number;
            },
            index: number,
          ) => ({
            sourceTaskId: task._id,
            title: task.title,
            description: task.description,
            dueDate: new Date(Date.now() + index * 86400000),
            status: "todo",
          }),
        ),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );

  const storageDirectory = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../../storage/documents",
  );
  await mkdir(storageDirectory, { recursive: true });
  const storageName = "demo-welcome.md";
  await writeFile(
    path.join(storageDirectory, storageName),
    demoDocumentText,
    "utf8",
  );
  await OnboardingDocument.findOneAndUpdate(
    { title: demoDocumentTitle },
    {
      $set: {
        title: demoDocumentTitle,
        originalName: "welcome-to-sprout.md",
        storageName,
        mimeType: "text/markdown",
        size: Buffer.byteLength(demoDocumentText),
        textContent: demoDocumentText,
        uploadedBy: admin._id,
        documentType: "resource",
        reviewStatus: "approved",
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  const handbookStorageName = "demo-team-handbook.md";
  await writeFile(path.join(storageDirectory, handbookStorageName), handbookText, "utf8");
  await OnboardingDocument.findOneAndUpdate(
    { title: handbookTitle },
    { $set: {
      title: handbookTitle,
      originalName: "sprout-team-handbook.md",
      storageName: handbookStorageName,
      mimeType: "text/markdown",
      size: Buffer.byteLength(handbookText),
      textContent: handbookText,
      uploadedBy: admin._id,
      documentType: "resource",
      reviewStatus: "approved",
    } },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  console.log(
    "Demo admin and employee accounts are ready for the recruiter preview.",
  );
}
