# Product Requirements Document — CareBridge (PS-01)

## 1. Product summary
CareBridge is a responsive, browser-based application that helps patients carry a coherent medical history between hospitals. It stores structured visit records and uses a patient-isolated Geniffy memory space to retrieve relevant context for a new visit.

## 2. Problem
Patients may visit multiple hospitals, while diagnoses, medicines, allergies and test history remain fragmented. Clinicians may lack context when prescribing or ordering tests.

## 3. Goals
- Create one consent-based contextual memory space per patient.
- Capture visit information in a structured form.
- Retrieve relevant history after the patient enters the current visit reason.
- Present a concise handoff briefing and visible safety checks.
- Allow patients to delete their records.

## 4. MVP scope
- Patient registration and sign-in.
- Structured visit capture: hospital, date, reason, diagnosis, medicines, allergies, tests and notes.
- Geniffy `briefing()` before contextual handoff.
- Save confirmed visit facts through Geniffy.
- Illustrative allergy-conflict and repeated-test checks.
- English/Bengali interface toggle.
- Patient deletion controls and synthetic demo data.

## 5. Out of scope for this scaffold
- Production hospital/clinician identity and access management.
- Cross-hospital sharing grants and consent workflow.
- Voice capture and prescription-image OCR.
- Comprehensive clinical decision support.
- Real patient data or production deployment.

## 6. Primary user flow
1. Patient creates an account.
2. Patient records a visit and confirms the information.
3. Structured visit is stored in MongoDB and a concise note is added to the patient's Geniffy space.
4. At a later visit, patient enters the current reason.
5. App calls Geniffy briefing with that reason and retrieves structured visit records.
6. App displays prior context and illustrative alerts for clinician verification.

## 7. Functional requirements
- FR-01: Users can register and sign in.
- FR-02: Each visit belongs to exactly one authenticated patient.
- FR-03: A patient can add and delete their own visits.
- FR-04: A current visit reason is required before briefing retrieval.
- FR-05: Geniffy memory is isolated by patient.
- FR-06: Geniffy failure must not prevent MongoDB visit storage.
- FR-07: The app checks supported demo allergy terms against active medicines.
- FR-08: The app flags matching tests recorded within the previous 30 days.
- FR-09: A patient can delete their account and trigger Geniffy space erasure.
- FR-10: UI provides English and Bengali labels for core surfaces.

## 8. Non-functional requirements
- Responsive desktop and mobile layout.
- Server-only secrets.
- HTTP-only, SameSite session cookie.
- Ownership checks on patient data endpoints.
- Clear warnings that alerts are not medical advice.
- MongoDB is the structured source of truth.

## 9. Demo acceptance criteria
- A test patient can register and add a visit at Hospital A with a penicillin allergy.
- A second visit at Hospital B can include an amoxicillin prescription.
- The handoff view flags the possible conflict.
- A repeated CBC in the configured time window is flagged.
- Patient can delete a visit and request account/history deletion.

## 10. Success measures
- Successful end-to-end demo without exposing secrets.
- Accurate persistence and patient isolation in tests.
- Clear, readable handoff in under 30 seconds.
- All alerts explain why clinician verification is required.
