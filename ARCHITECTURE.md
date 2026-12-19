# Architecture — CareBridge (PS-01)

## Overview
A Next.js modular monolith provides the browser UI and server API. MongoDB stores structured medical records. Geniffy provides supplementary, patient-isolated contextual memory. The application does not use microservices.

## Stack
- Next.js App Router, React and TypeScript
- Tailwind CSS
- Node.js route handlers
- MongoDB + Mongoose
- Geniffy Node SDK
- Zod validation
- bcryptjs password hashing
- jose signed session cookies

## Data ownership
- `User`: account identity and password hash.
- `Visit`: structured medical record linked to `userId`.
- Geniffy: one space per user, named `patient_<internal_user_id>`.

MongoDB is the authoritative structured record. Geniffy is a contextual index and must not be treated as a clinical source of truth.

## Request flow
1. Browser submits a request with the HTTP-only session cookie.
2. Route handler verifies session and obtains the internal user ID.
3. Database queries are scoped to that user.
4. For a new visit, validated structured data is written to MongoDB.
5. A patient-confirmed summary is added to the matching Geniffy space.
6. For a briefing, the current reason is required and passed as the cue to `mem.briefing({ cue })`.
7. The response includes the briefing, structured recent visits and deterministic demo alerts.

## Geniffy boundary
All Geniffy calls live in `src/lib/geniffy.ts`. `GENIFFY_API_KEY` is read server-side only. The SDK client is reused per process; each request binds to the current patient's space. Geniffy errors do not block a structured visit save.

## Safety checks
`src/lib/alerts.ts` includes a deliberately small demonstration matcher and a 30-day repeated-test check. It is not a complete drug-allergy interaction engine. Replace it with validated clinical data and clinical governance before any real-world use.

## Security baseline
- Password hashes, never plaintext passwords.
- HTTP-only, SameSite=Lax session cookie.
- Ownership-scoped reads and deletes.
- Server-side environment secrets.
- Zod input validation on visit creation.
- Synthetic demo records only.

Production additions: CSRF/rate limiting, stronger identity verification, audit logs, encryption and backup policy, consent grants, clinician roles, monitoring, retention controls and independent security review.

## Deployment
Deploy the Next.js application to a Node-compatible host, provision MongoDB Atlas, set environment variables in the hosting secret manager, and enable HTTPS. Never commit `.env.local`.
