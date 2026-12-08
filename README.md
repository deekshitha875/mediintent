# MediIntent
### Intent-Based Hospital Admin Portal — SNH-WD-05

> **Type one sentence. The app does everything.**

MediIntent converts a single natural language sentence into a complete, validated, executable hospital workflow — navigating pages, filtering patients, booking appointments, handling failures, and notifying doctors — automatically, in real time, in front of you.

---

## The Problem

Hospital admin staff waste 40+ clicks and 2+ minutes to book follow-up appointments for a small group of patients. They manually filter by condition, check discharge dates, verify doctor calendars, book slots one by one, and send notifications separately — through disconnected menus every single day.

There is no way to say *"book follow-ups for all diabetic patients discharged last week"* as a single action. Until now.

---

## Live Demo

🔗 **[mediintent.vercel.app](https://mediintent.vercel.app)**

🔗 **[GitHub Source Code](https://github.com/deekshitha875/mediintent)**

---

## Architecture

```mermaid
flowchart TD
    User["👤 User\n(text or voice)"]
    IB["Intent Bar\n(input + voice + history)"]
    GP["Groq AI Planner\nopenai/gpt-oss-120b\n< 2 seconds"]
    FB["Rule-Based Fallback\n(offline / timeout)"]
    VAL["Validator\n(schema + registry check)"]
    PE["Permission Engine\nDoctor / Nurse / Intern"]
    DR["Dry-Run Preview\n(permission pre-checks\nbefore execution)"]
    EX["Executor\n(sequential steps\nretry + clarification)"]
    AR["Action Registry\n8 reversible actions\nvalidate→execute→verify→undo"]
    ST["Zustand Store\npatients · slots · appointments\nnotifications · auditLog"]
    UI["React UI\nPatients · Doctors\nAppointments · Notifications\nAudit Log"]
    AL["Audit Log\ntimestamp · role · result\nbatch ID · source · undo"]

    User -->|sentence| IB
    IB --> GP
    GP -->|JSON plan| VAL
    GP -.->|fail / timeout| FB
    FB --> VAL
    VAL --> PE
    PE --> DR
    DR -->|Approve| EX
    EX --> AR
    AR --> ST
    ST --> UI
    AR --> AL
    PE -->|blocked| AL
```

---

## How It Works — One Sentence to 10 Bookings

```
"Schedule follow-ups for all diabetic patients discharged last week and notify their doctors"
           ↓
    Groq AI parses intent (1.2s)
           ↓
    5-step plan generated:
    1. openPage → Patients
    2. filterPatients → Diabetes, last 7 days
    3. selectPatients → all filtered
    4. bookAppointment → each patient with their doctor
    5. sendNotification → each involved doctor
           ↓
    Dry-run shown with permission checks
           ↓
    User clicks Approve & Run
           ↓
    AI cursor moves row by row — badges turn green
           ↓
    Dr. Rao runs out of slots → clarification card → reassign to Dr. Mehta
           ↓
    All 10 patients scheduled. Doctors notified. 9 seconds.
```

---

## Setup

```bash
# 1. Clone
git clone https://github.com/deekshitha875/mediintent
cd mediintent

# 2. Install
npm install

# 3. Add Groq API key (free at console.groq.com/keys)
echo "VITE_GROQ_API_KEY=your_key_here" > .env
# Without a key the app falls back to the rule-based planner — everything still works

# 4. Run
npm run dev        # → http://localhost:5173
npm run build      # production build
npm run preview    # preview production build
```

---

## Requirement → Feature Mapping

| SNH-WD-05 Requirement | Feature | File |
|-----------------------|---------|------|
| Intent interpretation | Groq AI parser + rule-based fallback with typo correction, Hindi/Telugu support | `src/planner/geminiPlanner.ts`, `src/planner/hardcodedPlans.ts` |
| Workflow generation | 5-step typed plan with dry-run preview and confidence score | `src/planner/types.ts`, `src/components/PlanPanel.tsx` |
| Permission validation | Role engine — Doctor/Nurse/Intern — checked per step before and during execution | `src/permissions/engine.ts` |
| Application execution | 8 reversible actions drive real UI state — navigation, filters, bookings, notifications | `src/actions/registry.ts`, `src/executor/executePlan.ts` |
| State verification | `verify()` on every action with human-readable "Verified: X" line in plan node | `src/actions/registry.ts`, `src/actions/runAction.ts` |
| Failure handling | Retry once → pause → clarification card → reassign to alternate doctor → continue | `src/executor/executePlan.ts` |
| Action history | Audit Log with timestamp, role, source (Manual/AI), batch ID, JSON export, one-click undo | `src/pages/AuditLogPage.tsx`, `src/store/useStore.ts` |

---

## Features

| Feature | Description |
|---------|-------------|
| 🤖 Groq AI Planner | Natural language → structured plan in under 2 seconds |
| 🔄 Rule-Based Fallback | Offline mode — works without internet, amber badge shown |
| 🎯 Dry-Run Preview | Full plan shown with live permission checks before execution |
| ⚡ AI Cursor | Animated blue dot moves to each row being acted on |
| 🔒 Permission Engine | Doctor / Nurse / Intern — 3 role levels, checked per action |
| 💡 Explain-Why Drawer | Click any blocked step — plain language reason + suggested fix |
| ↩️ One-Click Undo | Entire batch reversed — slots freed, badges reset, notifications removed |
| 📋 Audit Log | Every action logged with source (Manual/AI), role, result, batch ID |
| 🌐 Multilingual | English, Hindi, Telugu, Hinglish — all supported |
| 🗣️ Voice Input | Web Speech API — speak your intent, it auto-runs |
| 📊 Patient Timeline | Click any patient — full history, appointments, HbA1c risk badges |
| 📁 CSV Upload | Drop a CSV of MRNs — patients auto-selected instantly |
| ⚗️ What-If Mode | Run any plan in simulation — zero data changes |
| 🕐 Intent History | Recent queries saved — one click to re-run |
| 💡 Autocomplete | Suggestions appear as you type, Tab to accept |
| ⚡ Click Counter | Navbar shows total clicks saved by AI this session |
| 📈 Impact Badge | "Manual: 40 clicks, 2 min vs MediIntent: 1 sentence, 9s" |

---

## Project Structure

```
src/
├── actions/
│   ├── registry.ts        # 8 reversible actions (validate/execute/verify/undo)
│   └── runAction.ts       # Permission → validate → execute → verify → audit
├── components/
│   ├── AiCursor.tsx       # Animated cursor following executor
│   ├── BookingModal.tsx   # Per-patient booking with slot picker
│   ├── BulkActionBar.tsx  # Bulk book/reassign/notify for selected patients
│   ├── CsvUpload.tsx      # CSV drag-and-drop patient selection
│   ├── DemoMode.tsx       # 6 guided demo scenarios with typewriter effect
│   ├── IntentBar.tsx      # Input + voice + autocomplete + history
│   ├── Navbar.tsx         # Tabs + role switcher + demo button + click counter
│   ├── PatientTimeline.tsx # Patient history drawer
│   ├── PlanPanel.tsx      # Dry-run + step graph + clarification + summary
│   ├── Toast.tsx          # Toast notifications with undo button
│   └── VoiceButton.tsx    # Web Speech API microphone
├── data/
│   └── seed.ts            # 40 patients, 6 doctors, 120 slots (synthetic)
├── executor/
│   └── executePlan.ts     # Sequential executor with retry + clarification
├── pages/
│   ├── AppointmentsPage.tsx
│   ├── AuditLogPage.tsx
│   ├── DoctorsPage.tsx
│   ├── NotificationsPage.tsx
│   └── PatientsPage.tsx
├── permissions/
│   └── engine.ts          # Role-based permission check
├── planner/
│   ├── geminiPlanner.ts   # Groq API call + validation + retry + fallback
│   ├── hardcodedPlans.ts  # Rule-based fallback + typo correction + multilingual
│   ├── plannerContext.ts  # System prompt + action registry context
│   └── types.ts           # Plan, PlanStep, ClarificationRequest types
└── store/
    ├── usePlanStore.ts    # Execution phase, plan state, clarification, summary
    └── useStore.ts        # Patients, doctors, slots, filters, audit log
```

---

## Demo Scenarios

| Scenario | Role | What it shows |
|----------|------|---------------|
| Hero intent — full run | Doctor | AI plans, executes, Dr. Rao fails, recovers with Dr. Mehta, all 10 scheduled |
| Partial block | Nurse | All steps run until reassign — blocked mid-execution |
| Full block | Intern | bookAppointment + sendNotification blocked in dry-run |
| Typo tolerance | Doctor | "typoid" → Typhoid patients filtered |
| Ambiguous intent | Doctor | "book follow-ups" → clarification question |
| Telugu/Hindi | Doctor | Multilingual intent produces same plan |

---

## Security Note

The Groq API key is exposed client-side because this is a hackathon demo running on synthetic data. In production, all LLM calls should be proxied through a server-side endpoint with the key stored as a server environment variable.

All patient data is synthetic and generated at build time. No real patient information is used anywhere in this project.

---

## Built With

React 18 · Vite · TypeScript · Tailwind CSS · Zustand · Framer Motion · Lucide Icons · Groq AI · Web Speech API · Vercel

---

*MediIntent — SNH-WD-05 — Built by Deekshitha*
