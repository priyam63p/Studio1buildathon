# CareBridge

**Continuity of Care — Studio1 Buildathon 2026 (PS-01)**

A responsive, patient-controlled web application for organizing visit history and presenting relevant context when a patient moves between hospitals.

CareBridge combines structured visit records in MongoDB with a patient-isolated Geniffy memory space, while keeping clinically sensitive alerts clearly labeled as illustrative and requiring independent verification.

> **Demo and safety notice:** CareBridge is a student buildathon prototype, not a medical device or production EHR. Use synthetic data only. The allergy and repeated-test checks are intentionally limited demo rules, not comprehensive clinical decision support.

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [Demo Scenario](#demo-scenario)
- [How It Works](#how-it-works)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Using the Application](#using-the-application)
- [API Overview](#api-overview)
- [Project Structure](#project-structure)
- [Clinical and Deployment Limitations](#clinical-and-deployment-limitations)
- [Documentation](#documentation)

## Overview

Patients frequently visit multiple hospitals, but diagnoses, medicines, allergies, tests and follow-up instructions become fragmented across locations. CareBridge provides one patient-owned dashboard that can:

- record structured visit history;
- retrieve contextual memory for a current visit reason;
- display illustrative allergy and duplicate-test warnings;
- prepare a patient-held care passport;
- export or delete personal health records.

MongoDB is the authoritative source of structured records. Geniffy supplies supplementary contextual memory and is optional for the local UI/database demo.

## Key Features

### Patient health records

- Register and sign in with HTTP-only, SameSite session cookies.
- Add, view and delete structured visit records.
- Record hospital, date, reason, diagnosis, medicines, allergies, tests and clinical notes.
- Search visit history across hospitals and record fields.

### Contextual handoff

- Require a current visit reason before requesting a briefing.
- Retrieve patient-isolated contextual history through Geniffy.
- Present structured visits and a care snapshot alongside the contextual briefing.
- Keep the MongoDB save path working even when Geniffy is unavailable.

### Safety checks

- Check the demo penicillin/allergy terms against recorded medicines.
- Flag the same test within a configurable 30-day demonstration window.
- Show clear warning text and explanations instead of presenting alerts as diagnoses.

### Patient utilities

- Maintain a private visit-preparation checklist in the current browser session.
- Generate a printable care passport with a verification notice.
- Download the signed-in patient's visit history as a local JSON file.
- Add, edit and complete care follow-up reminders.
- Display optional browser reminders for due or overdue follow-ups while the dashboard is open.
- Switch between English and Bengali interface labels.
- Delete individual visits or the account and associated Geniffy memory.

## Demo Scenario

The built-in scenario uses synthetic records across two hospitals:

1. **City Care Hospital** records a penicillin allergy.
2. **Metro Multispeciality** records an amoxicillin prescription.
3. A recent complete blood count (CBC) is repeated within 30 days.

Create an account, choose **Load demo scenario**, enter a current visit reason and request a patient briefing. The app should expose both the allergy conflict and repeated-test warning for clinician verification.

These values are deliberately small, hard-coded demonstration rules and must not be used for real prescribing or clinical decisions.

## How It Works

1. The browser authenticates through a signed, HTTP-only session cookie.
2. API routes derive the internal user ID from the session.
3. Visit queries and mutations are restricted to that user.
4. A structured visit is validated and saved to MongoDB.
5. A patient-confirmed summary is added to `patient_<userId>` in Geniffy.
6. When briefing is requested, the current visit reason is passed to Geniffy as a cue.
7. The response combines contextual memory, structured recent visits and deterministic demo alerts.

```text
Browser
  |  HTTP-only session cookie
  v
Next.js route handlers
  |                      |
  v                      v
MongoDB               Geniffy
(source of truth)      (supplementary context)
```

## Tech Stack

- **Framework:** Next.js 15 App Router
- **Language:** React 19 + TypeScript
- **Styling:** Tailwind CSS
- **Database:** MongoDB + Mongoose
- **Context memory:** Geniffy Node SDK
- **Authentication:** jose + bcryptjs
- **Validation:** Zod

## Getting Started

### Prerequisites

- Node.js 18 or newer
- MongoDB Atlas or a local MongoDB instance
- A Geniffy API key only if contextual memory is required

### Installation

```bash
npm install
```

Create a local environment file:

```bash
cp .env.example .env.local
```

Set the required MongoDB and session values described below, then start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create a demo account and load the synthetic scenario.

### Available Scripts

```bash
npm run dev    # Start the Next.js development server
npm run build  # Create a production build
npm run start  # Run the production build
npm run lint   # Run the configured Next.js lint task
```

## Environment Variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `MONGODB_URI` | Yes | MongoDB Atlas or local database connection string |
| `JWT_SECRET` | Yes | Secret used to sign sessions; use a long random value of at least 32 characters |
| `GENIFFY_API_KEY` | Optional for local demo | Enables patient-isolated contextual briefing and memory |
| `OPENAI_API_KEY` | No | Reserved; the current implementation does not require it |

Never commit `.env.local` or real credentials.

## Using the Application

1. Register a test account or sign in.
2. Add a visit, or load the synthetic demo scenario.
3. Review the care snapshot and visit history.
4. Enter a current visit reason.
5. Select **Get patient briefing**.
6. Review the contextual summary and visible safety checks.
7. Search history or prepare for a visit using the checklist.
8. Print the care passport or download a JSON export when needed.
9. Delete a visit or the account through the dashboard controls.

Exported JSON may contain sensitive health information. Store it securely and share it only through approved channels.

## API Overview

All patient endpoints require the authenticated HTTP-only session cookie.

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create a patient account |
| `POST` | `/api/auth/login` | Start a session |
| `POST` | `/api/auth/logout` | End a session |
| `GET` | `/api/auth/me` | Read the authenticated account |
| `GET` / `POST` | `/api/visits` | List or create the patient's visits |
| `DELETE` | `/api/visits/:id` | Delete one patient-owned visit |
| `POST` | `/api/briefing` | Retrieve a contextual briefing |
| `POST` | `/api/demo/seed` | Load synthetic demo records |
| `DELETE` | `/api/account` | Delete account data and attempt memory erasure |

## Project Structure

```text
src/
  app/
    api/                 Next.js route handlers
    globals.css          Shared responsive styles
    layout.tsx           Root layout
    page.tsx             Patient dashboard
  lib/
    alerts.ts            Demo allergy and repeated-test rules
    auth.ts              Signed HTTP-only session handling
    db.ts                MongoDB connection
    geniffy.ts           Server-only Geniffy adapter
  models/
    User.ts              Account model
    Visit.ts             Structured visit model

PRD.md                   Product requirements
DESIGN.md                Product and visual specification
ARCHITECTURE.md          Architecture and security notes
```

## Clinical and Deployment Limitations

Before any real-world use, the project requires clinical governance and production hardening:

- replace the demo allergy matcher with maintained clinical terminology and a clinically governed interaction service;
- validate alert accuracy and false positives with qualified clinicians;
- add consent, revocation, audit logs, retention and access-grant workflows;
- add clinician identity and role management, hospital verification and patient-approved sharing;
- add CSRF protection, rate limiting, stronger password/reset and verification flows, and security monitoring;
- add encryption, backup, disaster recovery and retention controls appropriate to the jurisdiction;
- conduct privacy, legal, clinical and security reviews;
- configure HTTPS and production secret management;
- verify Geniffy erasure directly if account deletion returns while the external service is unavailable.

This scaffold does not implement prescription OCR, voice capture, hospital-to-hospital clinician access or comprehensive clinical decision support.

## Documentation

- [Product Requirements](PRD.md)
- [Design Specification](DESIGN.md)
- [Architecture](ARCHITECTURE.md)
- [Geniffy Getting Started](https://docs.geniffy.com/getting-started)
- [Geniffy Recall Context](https://docs.geniffy.com/recall/context)
- [Geniffy Correct and Forget](https://docs.geniffy.com/correct-and-forget)
