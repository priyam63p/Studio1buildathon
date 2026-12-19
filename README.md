# CareBridge — Continuity of Care (PS-01)

A responsive browser-based healthcare continuity demo for Studio1 Buildathon 2026. It demonstrates patient-controlled visit history, Geniffy contextual memory, doctor handoff briefings, allergy conflict warnings and recently repeated-test alerts.

> **Safety:** This is a student/demo starter, not a medical device or production-ready electronic health record. Use synthetic data only. Alerts are deliberately narrow illustrative rules, not a complete drug-interaction engine. Clinicians must independently verify records and decisions.

## Features

- Account registration and sign-in with HTTP-only session cookies.
- MongoDB visit records: hospital, date, reason, diagnosis, medicines, allergies, tests and notes.
- One isolated Geniffy memory space per account (`patient_<userId>`).
- Current-visit reason is required before requesting a Geniffy briefing.
- Allergy and repeated-test alerts are checked from structured MongoDB records.
- A care snapshot summarizes recorded visits, locations and allergy entries without treating them as verified or current.
- Search visit history by hospital, reason, diagnosis, allergy, medicine or test.
- A private visit-preparation checklist helps patients organize questions and records; its progress stays in the current browser session.
- Print a patient-held care passport with a clear verification notice; no public sharing link is created.
- Record and update follow-up dates and instructions provided by the care team, then mark reminders complete. Optional browser notifications flag due or overdue follow-ups while the dashboard is open; notification text does not include health details.
- Automatically check recorded visits for illustrative allergy conflicts and recently repeated tests, with the checks visible on the dashboard.
- Download the signed-in patient's visit history as a local JSON file for portability; the file contains sensitive health information and should be stored securely.
- Delete individual visit records or delete the account and its Geniffy space.
- English/Bengali interface toggle.
- Synthetic two-hospital demo scenario: a recorded penicillin allergy, a later amoxicillin prescription, and a repeated CBC.

## Requirements

- Node.js 18+
- MongoDB Atlas or local MongoDB
- Geniffy API key (optional for local UI/database demo; required for contextual memory)

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env.local` and fill in values:

   ```bash
   cp .env.example .env.local
   ```

   Set `MONGODB_URI` and a long random `JWT_SECRET`. Add `GENIFFY_API_KEY` to enable memory.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open http://localhost:3000 and create a demo account.

5. Choose **Load demo scenario** to insert synthetic records. Then enter a current visit reason and choose **Get patient briefing**.
6. Review the care snapshot, search the visit history, try the preparation checklist, and use **Print care passport** or **Download records**.
7. Add a follow-up date only when it was provided by the care team, then edit or mark that reminder complete from the follow-up panel.

## Geniffy integration

The Geniffy SDK is used only in server-side code in `src/lib/geniffy.ts`. The browser never receives the API key. Each authenticated patient is mapped to a separate memory space. The app calls `briefing({ cue })` before presenting contextual history and saves only structured, patient-entered visit facts after a visit is saved.

MongoDB remains the structured source of truth. Geniffy is supplementary context and may be unavailable without blocking the medical record save.

Official references:
- https://docs.geniffy.com/getting-started
- https://docs.geniffy.com/recall/context
- https://docs.geniffy.com/correct-and-forget

## Demo flow

1. Register a test account.
2. Load demo scenario.
3. Observe the previous City Care Hospital visit with a Penicillin allergy.
4. Observe the later Metro Multispeciality visit with an Amoxicillin prescription.
5. Enter a current visit reason and request a briefing.
6. Review the illustrative allergy conflict and repeated CBC warning.

The alert rules are intentionally small and must not be used for real prescribing.

## Important implementation notes before real deployment

- Replace demo allergy matching with a clinically governed, maintained drug-allergy terminology and interaction service; validate false positives and negatives with qualified clinicians.
- Add consent capture, revocation, audit trails, retention rules, access grants, emergency access policy and hospital identity verification.
- Add rate limiting, CSRF protection appropriate to deployment, stronger password policy, email verification, password reset and security monitoring.
- Add role-based clinician accounts and patient-approved sharing. This starter is patient-account only.
- Add OCR only with explicit patient review and confirmation before saving extracted fields.
- Add clinical review and legal/privacy/security assessment for the applicable jurisdiction.
- Configure production secrets, HTTPS, database backups, monitoring and least-privilege access.
- Account deletion attempts to erase the Geniffy space. If Geniffy is unavailable, verify erasure in the Geniffy console before treating deletion as fully complete.

## Project structure

```text
src/
  app/
    api/                 Next.js route handlers
    globals.css
    layout.tsx
    page.tsx             Responsive patient dashboard
  lib/
    alerts.ts            Demo allergy and repeated-test checks
    auth.ts              Signed HTTP-only session
    db.ts                MongoDB connection
    geniffy.ts           Server-only Geniffy adapter
  models/
    User.ts
    Visit.ts
```

## Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `MONGODB_URI` | Yes | MongoDB connection |
| `JWT_SECRET` | Yes | Session signing secret |
| `GENIFFY_API_KEY` | Optional for local demo | Server-side Geniffy key |
| `OPENAI_API_KEY` | Not currently used | Reserved for a future reviewed summarization provider |

## Limitations

- The current summary is a Geniffy briefing plus structured records, not a generated clinical assessment.
- Prescription-photo OCR and voice capture are not implemented in this first runnable scaffold.
- The demo scenario uses deliberately synthetic facts and hard-coded illustrative alert terms.
- Hospital-to-hospital access is not implemented; the demo shows the patient account's unified history. Add a consent grant and clinician role workflow before multi-hospital deployment.
