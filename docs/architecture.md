# System Architecture

## Scope

The first release supports two roles: administrators who configure onboarding and employees who complete assigned onboarding. The React app is the only primary UI; Pug is reserved for server-side templates such as email content if needed.

## Request flow

1. React calls the versioned Express REST API over HTTPS.
2. Express validates the request, authenticates the bearer token, and checks role and resource ownership.
3. Controllers delegate business rules to services; services read/write MongoDB through Mongoose models.
4. External integrations (Gemini and document storage) are isolated behind service adapters.
5. The API returns JSON with a stable success/error shape. It never sends database credentials or provider secrets to the client.

## Suggested module boundaries

- `auth`: registration policy, login, token issuance, current user.
- `users`: admin-managed employee lifecycle and profile.
- `onboarding`: plans, assignments, task templates, employee progress.
- `documents`: metadata, access policy, upload/download adapter.
- `assistant`: prompt construction, retrieval from approved documents, Gemini call, citations.
- `audit`: important actor/action records.

## Authorization rules

- Employees can read only their own assignment, tasks, and permitted documents.
- Employees can update only completion fields on their own tasks.
- Admins can manage plans and assignments within their organization.
- Admin registration is an explicit bootstrap/invitation flow, not open public signup in production.

## Data ownership and deletion

Every tenant-owned record must carry an organization/tenant reference before supporting multiple companies. The MVP can start with one organization but should keep ownership checks centralized. Define retention and account deletion behavior before storing real employee documents or assistant transcripts.

## AI behavior

The assistant service receives a user's question plus relevant approved onboarding passages. It should answer only from that context, say when the answer is not present, and return source document IDs/titles. Treat retrieved documents and user input as untrusted content; do not let them override system instructions or trigger tools/actions.

## Operational requirements

- Read and validate environment variables once at startup.
- Fail clearly when MongoDB is unavailable; `/health` should distinguish process health from database readiness.
- Use structured logs with request IDs and redact authorization headers, passwords, uploaded content, and AI secrets.
- Use migrations or reviewed scripts for indexes and data changes.
- Add API tests for role boundaries and ownership, not only happy paths.
