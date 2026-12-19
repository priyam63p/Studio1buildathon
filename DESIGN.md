# Design Specification — CareBridge

## Experience principles
- Patient-first: the patient controls what is recorded and can delete history.
- Clinician-readable: the handoff emphasizes current reason, allergies, medicines and recent tests.
- Calm and legible: restrained blue/teal palette, clear hierarchy and generous spacing.
- Safety-forward: warnings are visible but explicitly non-diagnostic.

## Main screens
1. **Authentication** — create account or sign in.
2. **Patient dashboard** — add a visit, request a briefing, inspect history.
3. **Briefing panel** — contextual memory, recent structured records and safety checks.
4. **History list** — visit date, hospital, diagnosis, allergy, medicine and tests.
5. **Account controls** — sign out and delete account/history.

## Interaction details
- A visit cannot be saved without a hospital name.
- Briefing requires the current visit reason.
- The demo data button is available only when history is empty.
- Each visit has a delete action.
- Account deletion requires confirmation.
- Language toggle changes primary dashboard/auth labels.

## Visual system
- Background: very light cool grey.
- Primary: deep blue.
- Accent: teal/green for neutral status.
- Warning: amber with text, not color alone.
- Cards: white surfaces, subtle borders, rounded corners.
- Typography: system sans-serif for speed and broad availability.

## Responsive behavior
- Desktop: two-column entry and briefing layout.
- Narrow screens: single-column stacking.
- Inputs use full width and touch-friendly spacing.
- History records stack vertically.

## Accessibility
- Semantic headings, labels and buttons.
- Inputs have visible labels.
- Warnings include explanatory text and symbols.
- Avoid color-only status communication.

## Clinical safety
No alert is a diagnosis. The allergy matcher is a limited demonstration rule set. A real implementation must use a validated clinical terminology source and be reviewed by qualified clinicians.
