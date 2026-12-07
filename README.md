# MediIntent

> **Intent-native hospital admin portal** — type one sentence, the app does it.

Built for **SNH-WD-05: WebIntentOS — Intent-Based Web Navigation**.

---

## Architecture

```mermaid
flowchart TD
    UI["React UI\n(Patients / Doctors /\nAppointments / Notifications /\nAudit Log)"]
    IB["Intent Bar\n(text + voice input)"]
    PL["Planner\n(Groq LLM)"]
    FB["Rule-based fallback\n(hardcodedPlans.ts)"]
    VAL["Validator\n(schema + registry check)"]
    PE["Permission Engine\n(Doctor / Nurse / Intern)"]
    EX["Executor\n(sequential steps,\nretry, clarification)"]
    AR["Action Registry\n(openPage, filterPatients,\nbookAppointment, sendNotification…)"]
    ST["Zustand Store\n(patients, slots, appointments,\nnotifications, auditLog)"]
    AL["Audit Log\n(every action logged\nwith source + undo)"]

    IB -->|intent text| PL
    PL -->|JSON plan| VAL
    PL -.->|LLM fails / timeout| FB
    FB -->|hardcoded plan| VAL
    VAL -->|valid plan| PE
    PE -->|permitted steps| EX
    PE -->|blocked steps| AL
    EX --> AR
    AR --> ST
    ST --> UI
    AR --> AL
```

---

## Setup

```bash
# 1. Install
npm install

# 2. Add your Groq API key
echo "VITE_GROQ_API_KEY=gsk_..." > .env
# Without a key the app falls back to the rule-based planner — everything still works.

# 3. Run
npm run dev        # → http://localhost:5173
npm run build      # production build
npm run preview    # preview production build
```

> **Dev panel** (Phase 2 test buttons): open `http://localhost:5173?dev=1`

---

## 3-Minute Demo Script

| Step | Action | What to say |
|------|--------|-------------|
| 1 | Click **Reset Demo**, role = Doctor | "Fresh state — 40 patients, Dr. Rao has only 2 free slots" |
| 2 | Type (or click chip): *"Schedule follow-ups for all diabetic patients discharged last week and notify their doctors"* | "One sentence — no clicks yet" |
| 3 | Plan Preview appears. Point out 5 steps, permission pills (all green for Doctor) | "Dry-run first — Approve & Run when ready" |
| 4 | Click **Approve & Run** | "Watch the app navigate, filter, select, and book — live" |
| 5 | Dr. Rao slots run out → clarification card | "It pauses and asks — click Yes" |
| 6 | Remaining patients move to Dr. Mehta | "Recovery — all 10 scheduled" |
| 7 | Summary card: Scheduled=10, impact badge | "14 manual clicks → 1 sentence" |
| 8 | Click **Undo all** | "Full rollback — slot freed, badges back to None" |
| 9 | Switch role to **Nurse** → run same intent | "reassignDoctor step is blocked — amber — rest continues" |
| 10 | Switch role to **Intern** → run same intent | "Every write step blocked in dry-run — nothing executes" |

---

## Requirement → Feature Mapping

| SNH-WD-05 Requirement | Feature | File |
|-----------------------|---------|------|
| Intent interpretation | Groq LLM + rule-based fallback | `src/planner/geminiPlanner.ts`, `src/planner/hardcodedPlans.ts` |
| Workflow generation | PlanStep graph, dry-run preview | `src/planner/types.ts`, `src/components/PlanPanel.tsx` |
| Permission validation | Role-based engine, pre-check pills | `src/permissions/engine.ts` |
| Application / API execution | Action registry, runAction pipeline | `src/actions/registry.ts`, `src/actions/runAction.ts` |
| State verification | `verify()` on every action | `src/actions/registry.ts` (each action) |
| Failure handling | Retry once, clarification card, slot reassignment | `src/executor/executePlan.ts` |
| Action history | Audit Log page with Source badge, JSON export | `src/pages/AuditLogPage.tsx`, `src/store/useStore.ts` |

---

## Security Note

The Groq API key is exposed client-side because this is a hackathon demo. In production, proxy all LLM calls through a server-side endpoint and store the key as a server environment variable.

All patient data is synthetic and generated at build time — no real patient information is used.
