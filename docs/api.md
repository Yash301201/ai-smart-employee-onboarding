# API Guide

Base URL: `http://127.0.0.1:8000/api/v1`  
JSON requests should use `Content-Type: application/json`. For protected endpoints send `Authorization: Bearer <accessToken>`.

## Authentication

### Recruiter demo accounts

`GET /auth/demo-accounts` is public and returns the two demo emails/passwords only when `DEMO_ACCOUNTS_ENABLED=true`; otherwise it returns `{ "enabled": false, "accounts": [] }`. Keep demo mode disabled in a deployed environment.

### Create an account

`POST /auth/register`

```json
{
  "name": "Jordan Lee",
  "email": "jordan@example.com",
  "password": "use-a-long-local-password",
  "role": "employee"
}
```

To create the first administrator, set `role` to `admin` and include the `adminSetupKey` value from `server/.env`. Only the first admin bootstrap is allowed. Registration returns `accessToken` and a public `user` object.

### Sign in / current user

`POST /auth/login` accepts `{ "email": "...", "password": "..." }`. `GET /auth/me` returns the authenticated user. `GET /auth/users` is administrator-only and lists employee accounts.

## Onboarding

### Create a plan (admin)

`POST /onboarding/plans`

```json
{
  "title": "Engineering first week",
  "description": "A guided start for new engineers.",
  "tasks": [
    {
      "title": "Meet your manager",
      "description": "Discuss the first month.",
      "dayOffset": 0
    },
    {
      "title": "Read the team handbook",
      "description": "Review our team practices.",
      "dayOffset": 1
    }
  ]
}
```

`GET /onboarding/plans` returns all plans for admins and plans assigned to the employee for employees.

### Assign a plan (admin)

`POST /onboarding/plans/:planId/assign`

```json
{ "employeeEmail": "jordan@example.com" }
```

The employee must register first. Each plan task becomes a separately trackable task on the assignment.

### Get journeys and update task state

`GET /onboarding/me` returns all assignments for admins and the signed-in employee's own assignments for employees.

`PATCH /onboarding/assignments/:assignmentId/tasks/:taskId`

```json
{ "status": "done" }
```

Allowed states: `todo`, `in_progress`, and `done`. Employees can update only their own tasks; admins can update any task.

## Documents

`GET /documents` lists shared metadata for authenticated users. Admins can upload `.txt` or `.md` files up to 5 MB using multipart form fields `title` and `file` with `POST /documents`. `GET /documents/:documentId/download` streams an authenticated download. Text up to 50,000 characters per file is available as assistant context.

## Assistant

`POST /assistant/ask`

```json
{ "question": "Where can I find the onboarding handbook?" }
```

Returns `{ "answer": "...", "sources": ["..."], "configured": true }`. If `GEMINI_API_KEY` is blank, the endpoint returns a configuration notice rather than an AI-generated response. The API key must remain in `server/.env`.

## Health

`GET /health` returns HTTP 200 with `database: "connected"` when MongoDB is connected, and HTTP 503 otherwise.

## Error shape

Errors return JSON such as `{ "message": "..." }`. Common status codes are 400 (invalid input), 401 (missing/invalid login token), 403 (role/ownership restriction), 404 (missing record), 409 (duplicate email), and 500 (unexpected server error).
