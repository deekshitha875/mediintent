# MediIntent — Complete Demo Video Script
## 5 Minutes | SNH-WD-05 | WebIntentOS: Intent-Based Web Navigation

---

## BEFORE YOU START RECORDING

- Open your live Vercel URL in Chrome
- Click **Reset Demo** button (top right of navbar)
- Role should show **Doctor** in the navbar
- Browser zoom = 100%
- Screen resolution = 1280×720 or higher
- Start your screen recorder (OBS / Loom / Screencastify)
- Take a deep breath — speak slowly and clearly

---

---

# 🎬 SCENE 1 — INTRODUCTION [0:00 – 0:30]

**[SHOW ON SCREEN: The Patients page with 40 patients visible, no filters applied]**

**SAY THIS:**

> "Hi everyone. My name is Deekshitha, and I built MediIntent.
>
> Look at this screen. This is a hospital admin dashboard. There are 40 patients here. 6 doctors. And right now — not a single follow-up appointment is booked for any of them.
>
> In a real hospital, a nurse or doctor has to manually filter patients by condition, check discharge dates, go through each doctor's calendar, pick available slots, book one by one, and then send notifications.
>
> I counted. For just 10 diabetic patients — that is 36 clicks. That is 2 minutes of repetitive work. Every single morning.
>
> MediIntent solves this with one sentence.
>
> Let me show you."

---

---

# 🎬 SCENE 2 — TYPE THE INTENT [0:30 – 1:00]

**[SHOW ON SCREEN: The intent bar at the top — the input field that says "Tell MediIntent what you need…"]**

**SAY THIS:**

> "This is the Intent Bar. Instead of clicking through menus and dropdowns, I just describe what I want — in plain English — exactly like I would tell a colleague.
>
> I am going to type this:"

**[ACTION: Click the intent bar. Type slowly so viewers can read every word:]**

> *"Schedule follow-ups for all diabetic patients discharged last week and notify their doctors"*

**[ACTION: Pause for 2 seconds after typing so judges can read it]**

**SAY THIS:**

> "One sentence. No special syntax. No dropdown. No form. Just plain English.
>
> I press Enter."

**[ACTION: Press Enter or click the Run button]**

---

---

# 🎬 SCENE 3 — AI PLANS IT [1:00 – 1:30]

**[SHOW ON SCREEN: The Plan Preview panel slides in from the right side. 5 steps appear. Point to the green AI planner badge at the top of the page.]**

**SAY THIS:**

> "Look at what just happened.
>
> The AI — running on Groq — read my sentence, understood exactly what I needed, and in just over 1 second it built a complete step-by-step workflow.
>
> You can see the response time right here in this green badge. It says AI planner with the milliseconds. That is Groq AI working in real time.
>
> Now look at the Plan Preview panel on the right side."

**[ACTION: Point to each step one by one]**

**SAY THIS:**

> "Step 1 — Navigate to the Patients page.
> Step 2 — Filter patients. Condition: Diabetes. Last 7 days discharge.
> Step 3 — Select all filtered patients.
> Step 4 — Book a follow-up appointment for each patient with their assigned doctor.
> Step 5 — Send a notification to every involved doctor.
>
> Five steps. All generated from one sentence.
>
> And this is a DRY RUN. The app shows me the complete plan BEFORE doing anything. Nothing has changed yet. I can review it, cancel it, or approve it.
>
> Notice these green badges next to each step — they say 'allowed'. That means my current role — Doctor — has permission to run every single one of these actions.
>
> This is the permission engine working live, before execution even begins.
>
> I am happy with the plan. I click Approve and Run."

**[ACTION: Click the big blue "Approve & Run" button at the top of the Plan Preview panel]**

---

---

# 🎬 SCENE 4 — LIVE EXECUTION [1:30 – 2:30]

**[SHOW ON SCREEN: The app starts executing. Keep the camera on the MAIN TABLE area — not the plan panel]**

**SAY THIS:**

> "Watch the app."

**[ACTION: Page automatically navigates to Patients. Wait 1 second.]**

**SAY THIS:**

> "Step 1 complete. It navigated to Patients by itself."

**[ACTION: Filters apply automatically. Condition shows Diabetes. Table shrinks to show exactly 10 patients.]**

**SAY THIS:**

> "Step 2 complete. The filter applied — Diabetes, discharged in the last 7 days. Exactly 10 patients appear. These are the right patients."

**[ACTION: All 10 checkboxes tick themselves automatically]**

**SAY THIS:**

> "Step 3 complete. All 10 patients selected. I did not touch a single checkbox."

**[ACTION: The blue glowing AI cursor dot appears on screen. It starts moving down the table row by row. The page scrolls to follow it. First patient badge turns green "Scheduled".]**

**SAY THIS:**

> "And now — this is the moment I want you to watch closely.
>
> See that glowing blue dot? That is the AI cursor. It is moving to each patient — one by one — booking a follow-up appointment in real time.
>
> As it touches each row, the Follow-up badge changes from grey 'None' to green 'Scheduled'.
>
> This is not a fake animation. This is the actual application state changing. The same Zustand store, the same actions a human would click — being driven by the AI automatically."

**[ACTION: After 2 patients booked — a blue card appears in the plan panel: "Dr. Rao has no free slots. Move 3 remaining patients to Dr. Anita Mehta?"]**

**SAY THIS:**

> "Stop — look at this.
>
> Dr. Rao ran out of appointment slots. His calendar is full.
>
> The system did not crash. It did not silently skip those patients. It did not show an error and stop.
>
> It PAUSED — and it asked me a question.
>
> 'Dr. Rao has no free slots. Move the remaining patients to Dr. Anita Mehta?'
>
> Dr. Mehta has the same specialty — Endocrinology. The system found her automatically.
>
> This is intelligent failure handling. The app recovered on its own and asked for confirmation before making a big decision.
>
> I click Yes."

**[ACTION: Click "Yes, move to Dr. Anita Mehta"]**

**[ACTION: Remaining patients get booked. All 10 badges now show green "Scheduled". The page scrolls to show each one.]**

**SAY THIS:**

> "All 10 patients scheduled.
>
> The ones Dr. Rao could handle — booked with Dr. Rao.
> The remaining ones — reassigned to Dr. Mehta and booked with her.
>
> Every single one. Done."

---

---

# 🎬 SCENE 5 — SUMMARY CARD [2:30 – 2:55]

**[SHOW ON SCREEN: The summary card that appeared at the bottom of the plan panel]**

**SAY THIS:**

> "The summary card shows the complete result.
>
> Steps run: completed successfully.
> Patients scheduled: 10.
> Time taken: 9 seconds.
>
> And this impact badge — look at this carefully.
>
> Manual: approximately 36 clicks, about 2 minutes.
> MediIntent: 1 sentence, 9 seconds.
>
> This number is not made up. It is calculated from the actual steps — 3 clicks per booking, 6 for navigation and filtering, 2 per notification. Real math."

**[ACTION: Point to the Navbar — "⚡ Saved 36 clicks today" badge]**

**SAY THIS:**

> "And this badge in the navbar — it keeps a running total of clicks saved this session. Already 36 clicks saved and we just ran one intent."

**[ACTION: Scroll up to see the Audit Log tab. Click it.]**

**SAY THIS:**

> "Every single action is recorded in the Audit Log. Timestamp, role, action name, what changed, the result — success, blocked, or failed — and the batch ID.
>
> This is your compliance record. Every booking, every notification, every permission decision — all logged."

**[ACTION: Click Export JSON button]**

**SAY THIS:**

> "One click — full audit trail as a JSON file. Ready for any compliance review."

---

---

# 🎬 SCENE 6 — UNDO ALL [2:55 – 3:10]

**[ACTION: Go back to the Plan panel (or find the summary card). Click "Undo all"]**

**SAY THIS:**

> "And if anything went wrong — or I want to start fresh —
>
> One click. Undo all.
>
> Watch."

**[ACTION: All 10 badges flip back to grey "None". Slots freed.]**

**SAY THIS:**

> "Every booking reversed. Every slot freed. Every notification removed. Perfect rollback.
>
> The entire batch undone in one click."

---

---

# 🎬 SCENE 7 — PERMISSION ENGINE [3:10 – 3:40]

**[ACTION: Click the role dropdown in the navbar. Switch from Doctor to Nurse.]**

**SAY THIS:**

> "Now let me show you the permission engine.
>
> I am switching my role to Nurse."

**[ACTION: Click the first chip — same hero intent runs. Plan preview appears.]**

**SAY THIS:**

> "Same intent. Same plan. Different role.
>
> Look at the dry run preview."

**[ACTION: Point to the reassignDoctor step — it shows amber "blocked"]**

**SAY THIS:**

> "Every step is allowed for a Nurse — except reassignDoctor. That step shows blocked in amber.
>
> Reassigning patients to a different doctor is a Doctor-only action. The system knows this before running a single line of code.
>
> I click that info icon to see why."

**[ACTION: Click the ⓘ icon on the blocked step]**

**SAY THIS:**

> "The Explain-Why drawer opens.
>
> It says: Blocked. Nurse role lacks permission for reassignDoctor. Requires Doctor role.
>
> And it gives me a suggestion — switch to Doctor role to perform this action.
>
> Plain language. No technical jargon. Any hospital staff member can understand this."

**[ACTION: Click Approve & Run with Nurse role]**

**SAY THIS:**

> "The plan runs. All the booking steps work. The notification works. Only the reassign step is skipped.
>
> The system is resilient — a blocked step does not stop everything else."

**[ACTION: Switch role to Intern]**

**SAY THIS:**

> "Now — Intern role."

**[ACTION: Run the same intent — plan appears with write steps showing amber blocked]**

**SAY THIS:**

> "Every write operation shows blocked in the dry run.
>
> I could click Approve — but nothing will execute.
>
> An intern can view patients, filter, check availability — but cannot book, cannot reassign, cannot send notifications.
>
> Zero data changes. That is exactly how interns should work in a hospital system."

---

---

# 🎬 SCENE 8 — COOL FEATURES [3:40 – 4:20]

**[ACTION: Switch back to Doctor. Click Reset Demo.]**

**SAY THIS:**

> "Let me quickly show a few more features that make this production-ready."

---

**[ACTION: Type "show me patients with typoid" — deliberately misspelled]**

**SAY THIS:**

> "Typo tolerance. I deliberately misspelled typhoid."

**[ACTION: Table shows Typhoid patients filtered]**

**SAY THIS:**

> "Corrected automatically. Typhoid patients filtered. No error message. The AI understood what I meant."

---

**[ACTION: Click on any patient's NAME in the table — the timeline drawer slides in from the right]**

**SAY THIS:**

> "Click any patient name — a full timeline drawer opens.
>
> Discharge information, diagnosis, all appointment history, all notifications sent, and the complete audit trail for this patient.
>
> And see these colour badges next to HbA1c — red means above 10%, high risk. Yellow means medium risk. Green means controlled.
>
> The system flags high-risk patients visually before you even do anything."

**[ACTION: Close the drawer]**

---

**[ACTION: Click the Telugu chip in the intent bar — "Diabetic patients follow-up book cheyyandi last week discharge ayina"]**

**SAY THIS:**

> "Language support. This is Telugu — my mother tongue.
>
> Real hospital staff in India do not always type in English. MediIntent supports Telugu and Hindi natively."

**[ACTION: Show the same plan generated]**

**SAY THIS:**

> "Same plan. Same result. Different language."

---

**[ACTION: Click the Simulate toggle — it turns purple]**

**SAY THIS:**

> "What-If simulation mode. Toggle this on — run any workflow — zero data changes.
>
> Perfect for training new staff or showing management what will happen before committing."

---

**[ACTION: Click the Upload CSV button on the Patients page]**

**SAY THIS:**

> "And CSV upload. In real hospitals, doctors get patient lists exported from other systems as CSV files.
>
> Drop the file — the matching patients get selected instantly. Then one click to book all of them.
>
> No manual hunting through 40 patients."

---

---

# 🎬 SCENE 9 — CLOSING [4:20 – 5:00]

**[SHOW ON SCREEN: The full app — navbar with saved clicks counter, intent bar, patients table, plan panel]**

**SAY THIS:**

> "Let me tell you what is under the hood.
>
> MediIntent has a custom intent parser connected to Groq AI — with a rule-based fallback when the internet is slow or the API is unavailable. The offline badge tells you which planner ran.
>
> There are 8 fully reversible actions — each one has validate, execute, verify, and undo built in. Every state change is tracked.
>
> There is a permission engine with three roles — Doctor, Nurse, Intern — checked before every single action.
>
> There is a sequential executor with retry logic — if something fails, it retries once, then pauses and asks for clarification instead of silently skipping.
>
> There is a full audit log with every action recorded — Manual or AI — with batch IDs and JSON export.
>
> Voice input works with the Web Speech API. The mic button in the intent bar — speak your intent — it transcribes and runs automatically.
>
> The whole app runs in the browser. No backend. No database. Everything is in memory. One command to deploy on Vercel.
>
> The problem statement — SNH-WD-05 — requires seven things:
>
> Intent interpretation — done.
> Workflow generation — done.
> Permission validation — done.
> Application execution — done.
> State verification — done.
> Failure handling — done.
> Action history — done.
>
> All seven. Working live. With a real AI planner, real role-based permissions, real failure recovery, and real undo.
>
> From 36 clicks to 1 sentence.
>
> That is MediIntent.
>
> Thank you."

---

---

# YOUTUBE VIDEO DETAILS

## Title
```
MediIntent — AI Books 10 Hospital Appointments From 1 Sentence | SNH-WD-05 Hackathon
```

## Description
```
MediIntent is an intent-native hospital admin portal.
Type one sentence → AI plans it → App executes it live → Full audit trail → One-click undo.

Built for SNH-WD-05: WebIntentOS — Intent-Based Web Navigation.

🔗 Live Demo: [YOUR VERCEL URL HERE]
🔗 GitHub: https://github.com/deekshitha875/mediintent

━━━━━━━━━━━━━━━━━━
TIMESTAMPS
━━━━━━━━━━━━━━━━━━
0:00 - Introduction — 36 clicks vs 1 sentence
0:30 - Typing the intent
1:00 - AI builds the plan in 1.2 seconds
1:30 - Live execution — AI cursor moves row by row
2:00 - Dr. Rao slots full — intelligent failure recovery
2:30 - Summary card — impact badge — undo all
3:10 - Nurse role — reassign blocked — Explain-Why drawer
3:35 - Intern role — fully blocked in dry run
3:40 - Typo correction (typoid → Typhoid)
3:50 - Patient timeline with HbA1c risk badges
3:55 - Telugu language support
4:05 - What-If simulation mode
4:10 - CSV upload
4:20 - Architecture summary + closing

━━━━━━━━━━━━━━━━━━
TECH STACK
━━━━━━━━━━━━━━━━━━
React + Vite + TypeScript + Tailwind CSS
Zustand + Framer Motion + Lucide Icons
Groq AI (openai/gpt-oss-120b)
Rule-based fallback planner
Web Speech API (voice input)
Vercel deployment

#hackathon #AI #react #hospital #intentUI #SNH #medtech #groq #typescript #webdev
```

## Thumbnail Text
**"36 clicks → 1 sentence"**
Use a screenshot of the app with the green "Scheduled" badges visible

---

---

# QUICK REFERENCE — WHAT TO DO AT EACH STEP

| Time | Action | What to click |
|------|--------|---------------|
| 0:00 | Show full patients table | Nothing — just show the screen |
| 0:30 | Type intent | Click intent bar → type the sentence |
| 0:55 | Run | Press Enter |
| 1:05 | Show plan | Point to right panel — 5 steps |
| 1:25 | Approve | Click blue "Approve & Run" button |
| 1:30 | Watch | Don't click anything — let it run |
| 2:00 | Clarification | Click "Yes, move to Dr. Anita Mehta" |
| 2:30 | Summary | Point to summary card |
| 2:45 | Navbar badge | Point to "⚡ Saved N clicks" |
| 2:50 | Audit log | Click Audit Log tab |
| 2:55 | Undo | Click "Undo all" button |
| 3:10 | Switch role | Click Doctor dropdown → Nurse |
| 3:15 | Run same intent | Click first chip |
| 3:20 | Explain-Why | Click ⓘ on blocked step |
| 3:30 | Switch to Intern | Click Nurse dropdown → Intern |
| 3:35 | Show blocked | Click first chip — show amber steps |
| 3:40 | Reset | Click Reset Demo |
| 3:42 | Typo | Type "show me patients with typoid" |
| 3:50 | Timeline | Click any patient name |
| 3:55 | Telugu | Click Telugu chip |
| 4:05 | Simulate | Click Simulate toggle |
| 4:10 | CSV | Click Upload CSV button |
| 4:20 | Closing speech | Show full app screen |

---

*MediIntent — SNH-WD-05 — Built by Deekshitha*
