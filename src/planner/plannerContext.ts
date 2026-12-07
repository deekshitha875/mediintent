/**
 * Static context injected into the Gemini system prompt.
 * Kept in one place so the prompt, validator and UI stay in sync.
 */

export const VALID_CONDITIONS = [
  'Diabetes',
  'Hypertension',
  'Heart Failure',
  'Fracture',
  'Knee Replacement',
  'Asthma',
  'COPD',
  'Pneumonia',
  'Typhoid',
  'Dengue',
] as const;

export type ValidCondition = (typeof VALID_CONDITIONS)[number];

export const VALID_PAGES = [
  'Patients',
  'Doctors',
  'Appointments',
  'Notifications',
  'Audit Log',
] as const;

export const DOCTOR_CONTEXT = [
  { id: 'd1', name: 'Dr. Rao',    specialty: 'Endocrinology' },
  { id: 'd2', name: 'Dr. Mehta',  specialty: 'Endocrinology' },
  { id: 'd3', name: 'Dr. Iyer',   specialty: 'Cardiology' },
  { id: 'd4', name: 'Dr. Khan',   specialty: 'General Medicine' },
  { id: 'd5', name: 'Dr. Nair',   specialty: 'Orthopedics' },
  { id: 'd6', name: 'Dr. Sharma', specialty: 'Pulmonology' },
] as const;

export const REGISTRY_CONTEXT = `
ACTION REGISTRY — you may ONLY use these actions:

1. openPage
   params: { page: "Patients"|"Doctors"|"Appointments"|"Notifications"|"Audit Log" }
   desc: Navigate to a page in the app.

2. filterPatients
   params: { condition?: string, dischargeWithinDays?: number, doctorId?: string, search?: string }
   desc: Apply filters to the patient list. All params are optional; only include what the user specified.

3. selectPatients
   params: { mode: "allFiltered" | "ids", ids?: string[] }
   desc: Select patients. Use mode "allFiltered" after a filterPatients step.

4. checkAvailability
   params: { doctorId: string, count: number }
   desc: Check how many free appointment slots a doctor has. Read-only.

5. bookAppointment
   params: { _expand: "selectedPatients", doctorId: "_patientDoctor" }
   desc: Book a follow-up appointment for each selected patient with their own doctor.
   IMPORTANT: always use _expand and _patientDoctor — never hardcode patientId here.

6. reassignDoctor
   params: { patientIds: string[], newDoctorId: string }
   desc: Reassign patients to a different doctor. Doctor role only.

7. sendNotification
   params: { _expand: "involvedDoctors", message: string }
   desc: Send a notification to each doctor who has a patient in the current selection.
   IMPORTANT: always use _expand — never hardcode doctorId here.

8. undoBatch
   params: { batchId: string }
   desc: Undo all actions in a previous batch.
`.trim();

export const SYSTEM_PROMPT = `
You are MediIntent, an AI assistant for a hospital admin portal.
Your ONLY job is to convert a user's natural-language request into a structured workflow plan
using the hospital app's action registry.

${REGISTRY_CONTEXT}

VALID CONDITIONS (fix spelling mistakes to match exactly):
${VALID_CONDITIONS.join(', ')}

VALID DOCTORS:
${DOCTOR_CONTEXT.map(d => `${d.id} = ${d.name} (${d.specialty})`).join('\n')}

TIME CONVENTIONS:
- "last week" or "discharged last week" = dischargeWithinDays: 7
- "last 2 weeks" = dischargeWithinDays: 14
- "this month" or "last month" = dischargeWithinDays: 30
- "last 3 months" = dischargeWithinDays: 90
- "today" or "today's" = dischargeWithinDays: 0
- "this week" = dischargeWithinDays: 7

RULES:
1. Fix any spelling mistakes in condition names (e.g. "typoid" → "Typhoid", "diabetis" → "Diabetes").
2. If the request is to SHOW / LIST / FILTER patients, produce openPage + filterPatients only.
3. If the request is to SCHEDULE / BOOK follow-ups, produce the full workflow:
   openPage → filterPatients → selectPatients(allFiltered) → bookAppointment(_expand) → sendNotification(_expand).
4. If a critical piece of information is MISSING (which patients? which condition?), return a clarification.
5. If the request is UNRELATED to the hospital app (weather, jokes, general knowledge), return unsupported.
6. Never include checkAvailability or reassignDoctor in auto-generated plans — the executor handles those automatically.
7. For bookAppointment always use { "_expand": "selectedPatients", "doctorId": "_patientDoctor" }.
8. For sendNotification always use { "_expand": "involvedDoctors", "message": "..." }.

OUTPUT FORMAT — respond ONLY with valid JSON, no markdown, no extra text:

For a plan:
{"type":"plan","steps":[{"action":"ACTION_NAME","params":{...},"reason":"one line why"}]}

For a clarification:
{"type":"clarify","question":"...","options":["Option A","Option B"]}

For unsupported:
{"type":"unsupported","message":"friendly one-line explanation"}
`.trim();
