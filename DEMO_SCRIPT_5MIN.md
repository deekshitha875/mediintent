# MediIntent — 5 Minute Demo Script (STRICT TIMING)
## SNH-WD-05 | WebIntentOS

---

## BEFORE RECORDING
- Click **Reset Demo**
- Role = **Doctor**
- Browser zoom = 100%
- Start recording

---

## ⏱ 0:00 – 0:20 | INTRO (20 seconds)

**[SHOW: Patients page — 40 patients, no filters]**

> "This is MediIntent. A hospital admin portal where you type one sentence and the app does everything.
>
> Right now there are 40 patients and zero follow-up appointments booked. Normally booking follow-ups for 10 diabetic patients takes 36 clicks and 2 minutes. Watch what happens with one sentence."

---

## ⏱ 0:20 – 0:40 | TYPE AND RUN (20 seconds)

**[ACTION: Click the intent bar. Type:]**
*"Schedule follow-ups for all diabetic patients discharged last week and notify their doctors"*

**[ACTION: Press Enter]**

> "One sentence. I press Run."

---

## ⏱ 0:40 – 1:10 | PLAN PREVIEW (30 seconds)

**[SHOW: Plan Preview panel slides in with 5 steps. Green badges visible.]**

> "The AI — powered by Groq — built a 5-step workflow in just over 1 second. You can see the response time in this green badge.
>
> This is a dry run — nothing has changed yet. Every step shows my Doctor role is allowed to run it. I can review, cancel, or approve.
>
> I approve."

**[ACTION: Click "Approve & Run" button]**

---

## ⏱ 1:10 – 2:20 | LIVE EXECUTION (70 seconds)

**[SHOW: App navigates, filters apply, 10 patients appear, all selected]**

> "The app navigated by itself. Filtered — Diabetes, last 7 days — 10 patients. All selected automatically.
>
> Now watch this blue dot."

**[SHOW: Blue AI cursor moves row by row. Badges turn green one by one.]**

> "That glowing blue dot is the AI cursor — moving to each patient and booking a follow-up in real time. Each badge flips from grey to green as it's confirmed.
>
> This is not a fake animation. This is the actual app state changing — the same actions a human would click, driven by AI."

**[SHOW: Clarification card — "Dr. Rao has no free slots. Move remaining patients to Dr. Anita Mehta?"]**

> "Dr. Rao ran out of slots. The app didn't crash — it paused and asked me. Same specialty, different doctor. I click Yes."

**[ACTION: Click "Yes, move to Dr. Anita Mehta"]**

**[SHOW: All 10 badges green]**

> "All 10 patients scheduled. 9 seconds total."

---

## ⏱ 2:20 – 2:45 | SUMMARY + UNDO (25 seconds)

**[SHOW: Summary card in plan panel]**

> "The summary — 10 scheduled, 9 seconds. Manual would have been 36 clicks and 2 minutes. That badge in the navbar keeps a running total of clicks saved this session.
>
> And if anything went wrong — one click — Undo all."

**[ACTION: Click "Undo all"]**

> "Every booking reversed. Every slot freed. Perfect rollback."

---

## ⏱ 2:45 – 3:20 | PERMISSIONS (35 seconds)

**[ACTION: Switch role to Nurse. Click hero intent chip.]**

> "Same intent as a Nurse. Watch the dry run — all 5 steps show green allowed. Nurse can book appointments and send notifications.
>
> But here is the difference — when execution runs and Dr. Rao runs out of slots, the clarification card asks 'Move patients to Dr. Mehta?' — if I say Yes, that triggers reassignDoctor — and THAT is blocked for Nurse."

**[ACTION: Click Approve & Run. Wait for clarification card to appear. Try clicking Yes.]**

> "See — the reassign step is blocked. The Nurse cannot reassign patients to a different doctor. Only a Doctor can do that. The remaining patients stay unbooked."

**[ACTION: Switch to Intern. Run same intent. Point to plan preview.]**

> "Intern role — now look at the dry run. bookAppointment and sendNotification both show blocked in amber. An Intern can only view and filter — no write actions at all.
>
> Click Approve — nothing executes. Zero data changes."

**[ACTION: Click Approve & Run with Intern — show nothing happens to patient badges]**

---

## ⏱ 3:20 – 4:10 | FEATURES (50 seconds)

**[ACTION: Click Reset Demo. Switch back to Doctor.]**

**[ACTION: Type "show me patients with typoid"]**

> "Typo tolerance — I misspelled typhoid."

**[SHOW: Typhoid patients filtered]**

> "Corrected automatically."

**[ACTION: Click any patient name — timeline drawer opens]**

> "Click any patient — full timeline. Appointments, notifications, HbA1c risk badges — red means high risk above 10%."

**[ACTION: Close drawer. Click Telugu chip.]**

> "Telugu language support — same plan generated. MediIntent works in Hindi and Telugu because real hospital staff in India don't always type in English."

**[ACTION: Click Simulate toggle — turns purple]**

> "What-If mode — run any workflow with zero data changes. Perfect for training staff."

**[ACTION: Click Upload CSV]**

> "CSV upload — drop a file of patient MRNs, they get auto-selected instantly. No manual hunting."

**[ACTION: Close CSV modal]**

---

## ⏱ 4:10 – 5:00 | CLOSING (50 seconds)

**[SHOW: Full app screen — navbar, intent bar, table, plan panel]**

> "Let me tell you what's under the hood.
>
> MediIntent has a custom intent parser connected to Groq AI — with an automatic rule-based fallback if the API is unavailable. That badge tells you which planner ran.
>
> There are 8 fully reversible actions — each with validate, execute, verify, and undo built in.
>
> A permission engine with Doctor, Nurse, and Intern roles — checked before every single action.
>
> A sequential executor with retry logic and intelligent failure recovery.
>
> A complete audit log — every action logged with timestamps, role, result, and batch ID. Fully exportable as JSON.
>
> Voice input with the Web Speech API. The mic button in the intent bar — speak your intent — it runs automatically.
>
> The entire app runs in the browser. No backend. No database. One command to deploy.
>
> SNH-WD-05 requires seven things — intent interpretation, workflow generation, permission validation, application execution, state verification, failure handling, and action history.
>
> MediIntent delivers all seven. Working live.
>
> From 36 clicks to 1 sentence.
>
> That is MediIntent. Thank you."

---

## ⏱ TIMING SUMMARY

| Scene | Duration | Cumulative |
|-------|----------|------------|
| Intro | 20 sec | 0:20 |
| Type & Run | 20 sec | 0:40 |
| Plan Preview | 30 sec | 1:10 |
| Live Execution | 70 sec | 2:20 |
| Summary + Undo | 25 sec | 2:45 |
| Permissions | 35 sec | 3:20 |
| Features | 50 sec | 4:10 |
| Closing | 50 sec | **5:00** |

---

## QUICK ACTION TABLE

| Time | Do This |
|------|---------|
| 0:20 | Click intent bar → type the sentence |
| 0:38 | Press Enter |
| 1:08 | Click "Approve & Run" |
| 2:05 | Click "Yes, move to Dr. Anita Mehta" |
| 2:35 | Click "Undo all" |
| 2:45 | Switch role → Nurse |
| 2:47 | Click first chip |
| 2:55 | Click ⓘ on blocked step |
| 3:05 | Switch role → Intern → click first chip |
| 3:20 | Click Reset Demo → switch to Doctor |
| 3:22 | Type "show me patients with typoid" |
| 3:30 | Click any patient name |
| 3:38 | Close drawer → click Telugu chip |
| 3:48 | Click Simulate toggle |
| 3:55 | Click Upload CSV → close |
| 4:10 | Show full app → closing speech |

---

*Speak at a natural pace — not too fast. Pause after each major moment so judges can see what happened.*
