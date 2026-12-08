# MediIntent — CORRECT 5-Minute Demo Script
## Verified against actual code permissions

---

## WHAT ACTUALLY HAPPENS FOR EACH ROLE (read this first)

| Action | Doctor | Nurse | Intern |
|--------|--------|-------|--------|
| openPage | ✅ | ✅ | ✅ |
| filterPatients | ✅ | ✅ | ✅ |
| selectPatients | ✅ | ✅ | ✅ |
| bookAppointment | ✅ | ✅ | 🔴 blocked |
| sendNotification | ✅ | ✅ | 🔴 blocked |
| reassignDoctor | ✅ | 🔴 blocked | 🔴 blocked |

**NURSE dry run** = all 5 hero steps show GREEN. Nurse block only happens DURING EXECUTION when Dr. Rao runs out of slots and the clarification card asks to reassign.

**INTERN dry run** = bookAppointment and sendNotification show AMBER blocked. The first 3 steps are green.

---

## BEFORE RECORDING
- Click **Reset Demo**
- Role = **Doctor**
- Browser zoom = 100%
- Start recording

---

## ⏱ 0:00 – 0:20 | INTRO

**[SHOW: Patients page — 40 patients, no filters]**

> "This is MediIntent — a hospital admin portal where you type one sentence and the app does everything automatically.
>
> 40 patients. 6 doctors. Zero follow-up appointments booked. Normally booking follow-ups for 10 diabetic patients takes 36 clicks and 2 minutes. Watch what happens with one sentence."

---

## ⏱ 0:20 – 0:40 | TYPE AND RUN

**[ACTION: Click the intent bar. Type slowly:]**
> *"Schedule follow-ups for all diabetic patients discharged last week and notify their doctors"*

**[ACTION: Press Enter]**

> "One sentence. I press Run."

---

## ⏱ 0:40 – 1:10 | PLAN PREVIEW

**[SHOW: Plan Preview panel slides in with 5 steps. All show green allowed.]**

> "The AI — powered by Groq — built a 5-step plan in just over 1 second. You can see the response time in this green badge.
>
> This is a dry run — nothing has changed yet. All 5 steps show green — my Doctor role is allowed to do everything.
>
> Step 1 navigate, Step 2 filter, Step 3 select, Step 4 book appointments, Step 5 notify doctors.
>
> I approve."

**[ACTION: Click the blue "Approve & Run" button]**

---

## ⏱ 1:10 – 2:20 | LIVE EXECUTION

**[SHOW: App navigates automatically, filters apply, 10 patients appear, all selected]**

> "The app navigated by itself. Filtered — Diabetes, last 7 days — exactly 10 patients. All 10 selected automatically. I touched nothing."

**[SHOW: Blue glowing AI cursor appears. Moves row by row. Badges turn green.]**

> "See that blue glowing dot — the AI cursor. It's moving to each patient one by one and booking a follow-up appointment. Each badge flips from grey None to green Scheduled in real time.
>
> This is the actual app state changing — not a demo. Same actions a human would click, driven by AI."

**[SHOW: After 2 patients — clarification card appears: "Dr. Rao has no free slots. Move remaining patients to Dr. Anita Mehta?"]**

> "Dr. Rao ran out of slots. The app didn't crash — it paused and asked me. Dr. Mehta has the same specialty. I click Yes."

**[ACTION: Click "Yes, move to Dr. Anita Mehta"]**

**[SHOW: Remaining patients booked. All 10 badges green.]**

> "All 10 patients scheduled. 9 seconds total."

---

## ⏱ 2:20 – 2:45 | SUMMARY + UNDO

**[SHOW: Summary card in plan panel. Point to impact badge.]**

> "Summary — 10 scheduled, 9 seconds. Manual would have been 36 clicks and 2 minutes. That badge in the navbar shows total clicks saved this session.
>
> And if anything went wrong — one click — Undo all."

**[ACTION: Click "Undo all"]**

> "Every booking reversed. Every slot freed. Perfect rollback."

---

## ⏱ 2:45 – 3:30 | PERMISSIONS

**[ACTION: Switch role to Nurse in the navbar dropdown]**

**[ACTION: Click the first chip — same hero intent]**

> "Same intent as a Nurse. The dry run shows all 5 steps green — Nurse can book appointments and send notifications."

**[ACTION: Click Approve & Run. Watch it execute.]**

> "It runs — navigates, filters, selects, starts booking. But Dr. Rao runs out of slots again — the clarification card asks to reassign patients to Dr. Mehta.
>
> Watch what happens when I click Yes."

**[ACTION: Click Yes on the clarification card]**

**[SHOW: Reassign step runs — it gets blocked. Remaining patients stay unbooked.]**

> "Blocked. A Nurse cannot reassign patients to a different doctor. That action requires Doctor role only.
>
> The patients that could be booked with Dr. Rao were booked. The rest are stuck — because the Nurse doesn't have the authority to reassign them. That's the permission engine working exactly as it should."

**[ACTION: Click ⓘ info icon on the blocked step in the plan panel]**

> "The Explain-Why drawer tells me exactly why — Nurse role lacks permission for reassignDoctor. Requires Doctor."

---

**[ACTION: Switch role to Intern. Click first chip again.]**

> "Now — Intern role. Watch the dry run."

**[SHOW: Plan preview — openPage green, filterPatients green, selectPatients green, bookAppointment AMBER blocked, sendNotification AMBER blocked]**

> "The first 3 steps are green — an Intern can navigate and filter. But bookAppointment and sendNotification are blocked in amber before we even run anything.
>
> I click Approve — the page navigates, the filter applies, patients get selected — but no appointments are booked and no notifications are sent. Zero write actions."

**[ACTION: Click Approve & Run. Show table filters but badges stay grey.]**

---

## ⏱ 3:30 – 4:15 | FEATURES

**[ACTION: Click Reset Demo. Switch back to Doctor.]**

**[ACTION: Type "show me patients with typoid"]**

> "Typo tolerance — I misspelled typhoid."

**[SHOW: Typhoid patients appear]**

> "Corrected and filtered automatically."

---

**[ACTION: Click any patient name — timeline drawer opens]**

> "Click any patient name — full history. All appointments, notifications, HbA1c risk badges — red means high risk above 10%."

**[ACTION: Close drawer]**

---

**[ACTION: Click the Telugu chip]**

> "Telugu language support — same plan, different language. Because real hospital staff in India don't always type in English."

---

**[ACTION: Click Simulate toggle — turns purple]**

> "What-If mode — run any workflow with zero data changes. Perfect for training."

---

**[ACTION: Go to Patients page. Click Upload CSV.]**

> "CSV upload — drop a file of patient MRNs, they get auto-selected instantly."

**[ACTION: Close CSV modal]**

---

## ⏱ 4:15 – 5:00 | CLOSING

**[SHOW: Full app — navbar, intent bar, patients table]**

> "MediIntent is built on a custom intent parser connected to Groq AI — with an automatic rule-based fallback if the API is unavailable.
>
> There are 8 fully reversible actions with validate, execute, verify, and undo built in.
>
> A permission engine with Doctor, Nurse, and Intern roles — checked before every action.
>
> An executor with retry logic and intelligent failure recovery — it doesn't crash, it asks.
>
> A full audit log — every action logged with timestamp, role, result, and batch ID. Exportable as JSON.
>
> Voice input, Hindi and Telugu support, What-If simulation mode, CSV upload, intent history, patient timeline — all built in.
>
> No backend. No database. Runs entirely in the browser.
>
> SNH-WD-05 requires intent interpretation, workflow generation, permission validation, application execution, state verification, failure handling, and action history.
>
> MediIntent delivers all seven.
>
> From 36 clicks to 1 sentence. That is MediIntent. Thank you."

---

## ⏱ TIMING

| Scene | Time | Total |
|-------|------|-------|
| Intro | 20s | 0:20 |
| Type & Run | 20s | 0:40 |
| Plan Preview | 30s | 1:10 |
| Live Execution | 70s | 2:20 |
| Summary + Undo | 25s | 2:45 |
| Permissions | 45s | 3:30 |
| Features | 45s | 4:15 |
| Closing | 45s | **5:00** |

---

## QUICK REFERENCE TABLE

| Time | Click This |
|------|-----------|
| 0:20 | Intent bar → type sentence |
| 0:38 | Press Enter |
| 1:08 | Approve & Run |
| 2:05 | Yes, move to Dr. Anita Mehta |
| 2:35 | Undo all |
| 2:45 | Switch → Nurse |
| 2:47 | Click first chip |
| 2:52 | Approve & Run |
| 3:05 | Yes on clarification card |
| 3:12 | Click ⓘ on blocked step |
| 3:18 | Switch → Intern |
| 3:20 | Click first chip |
| 3:25 | Approve & Run → show grey badges |
| 3:30 | Reset Demo → switch Doctor |
| 3:32 | Type "show me patients with typoid" |
| 3:40 | Click any patient name |
| 3:48 | Close drawer → click Telugu chip |
| 3:56 | Click Simulate toggle |
| 4:03 | Click Upload CSV → close |
| 4:15 | Closing speech |

---

## KEY THINGS TO REMEMBER

1. **Nurse dry run** = all 5 steps GREEN — say "Nurse can do everything... except reassign"
2. **Nurse block** happens DURING execution when Dr. Rao runs out of slots and you click Yes on the clarification card
3. **Intern dry run** = first 3 green, last 2 (bookAppointment + sendNotification) AMBER blocked
4. **Intern execution** = page navigates and filters but zero bookings happen
