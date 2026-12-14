# Sprout — AI-Powered Employee Onboarding

A full-stack onboarding MVP for administrators and employees. Admins create reusable onboarding plans, assign them to employees, and share resources. Employees see their assigned journey, mark tasks complete, and ask an assistant grounded in team resources.

## Stack

- React 19, TypeScript, Vite
- Node.js, Express 5, TypeScript
- MongoDB and Mongoose
- JWT authentication and bcrypt password hashing
- Optional Gemini API integration, called only from the server

## Features currently implemented

- Employee registration, sign in, profile endpoint, and initial admin bootstrap.
- Admin-only creation of onboarding plans and assignment to registered employees.
- Employee-specific task completion and overall progress.
- Admin document upload for `.txt` and `.md` files (5 MB maximum); authenticated downloads.
- Optional Gemini assistant that uses shared document text and assigned plan/task details as context. It reports sources and instructs the model not to invent policy. Without a Gemini key, it returns a setup message.
- Responsive React UI for admin and employee workspaces.

This is a local development MVP. Before production, add company invitations/tenant isolation, password reset and email verification, document virus scanning and cloud storage, audit retention, robust AI evaluation, and deployment hardening.

## Prerequisites

- Node.js LTS and npm
- MongoDB Community Server running locally, or a MongoDB Atlas connection string
- Optional Gemini API key from Google AI Studio

## Setup on Windows PowerShell

Run commands from the project root:

```powershell
Copy-Item .\server\.env.example .\server\.env
```

Edit `server/.env`. Set `MONGODB_URI` to your local MongoDB URL or Atlas connection string. Replace the sample `JWT_SECRET` with a random value of at least 32 characters. Change `ADMIN_SETUP_KEY` to a private value you will enter once when creating the first administrator. Put your Gemini API key in `GEMINI_API_KEY` if you want AI answers.

Install packages (already done in this checkout):

```powershell
npm install
```

Start MongoDB Community as a Windows service, then run both apps:

```powershell
Get-Service MongoDB
npm run dev
```

The web client is at `http://127.0.0.1:5173` (Vite uses `5174` if `5173` is already busy); the API is at `http://127.0.0.1:8000`. Check API and database readiness at `http://127.0.0.1:8000/api/v1/health`. The current local URI targets the `ai-smart-employee-onboarding` database shown in Compass. The app writes users to `users`; the manually created `employees` collection is not used.

## Recruiter demo logins

With `DEMO_ACCOUNTS_ENABLED=true`, the server seeds both demo users, an onboarding plan, an assignment, and a welcome document into MongoDB on startup. The login page displays the credentials, lets visitors fill the login form, and offers one-click entry for each role.

| Role     | Email                       | Password              |
| -------- | --------------------------- | --------------------- |
| Admin    | `admin.demo@example.com`    | `SproutAdmin2026!`    |
| Employee | `employee.demo@example.com` | `SproutEmployee2026!` |

Demo activity is shared in the same database. Keep demo mode for a recruiter preview only; set `DEMO_ACCOUNTS_ENABLED=false` before deployment so the public credentials endpoint is disabled.

## First-use flow

1. Open the client and select **Create an account**.
2. Create the first administrator account and enter the `ADMIN_SETUP_KEY` from `server/.env`. Only the first admin can be created this way.
3. Register each employee account.
4. Sign in as admin, create a plan (one task per line), and assign it to an employee email.
5. Sign in as that employee to complete the assigned tasks.
6. As admin, add team reference `.txt` or `.md` files under Documents. Add a Gemini key to enable AI-generated answers from these resources.

For a quick local demo, the generated `server/.env` uses `ADMIN_SETUP_KEY=local-admin-setup-change-me`. Change it before sharing the project or deploying it. Do not commit `server/.env` or real keys.

## API overview

All routes use the `/api/v1` prefix. Authenticated routes require `Authorization: Bearer <accessToken>`.

- `GET /health` — process and MongoDB readiness
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `GET /auth/users` (admin)
- `GET/POST /onboarding/plans` (create is admin-only)
- `POST /onboarding/plans/:planId/assign` (admin)
- `GET /onboarding/me`
- `PATCH /onboarding/assignments/:assignmentId/tasks/:taskId`
- `GET/POST /documents`, `GET /documents/:documentId/download`
- `POST /assistant/ask`

Payload examples and role notes are in [docs/api.md](docs/api.md).

## Build

```powershell
npm run build
```

## Source layout

- `client/src/App.tsx` — role-aware navigation and MVP screens
- `client/src/lib/api.ts` — JSON/multipart API helper and token handling
- `server/src/config` — validated environment and MongoDB connection
- `server/src/models` — Mongoose models
- `server/src/middleware` — JWT authentication and admin authorization
- `server/src/routes` — REST endpoints and request validation
- `server/storage/documents` — local document storage created at runtime; not committed
