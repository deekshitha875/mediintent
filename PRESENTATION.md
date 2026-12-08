# MediIntent — Presentation Slide Content
## SNH-WD-05 | WebIntentOS: Intent-Based Web Navigation
## Use Google Slides or Canva — Dark theme, blue accents

---

---

# SLIDE 1 — TITLE SLIDE

**Background:** Dark navy blue (#0f172a)
**Layout:** Centered

```
[ Hospital cross icon — white, top center ]

MediIntent

Intent-Based Hospital Admin Portal

"Type what you need. The app does it."

─────────────────────────────────

SNH-WD-05  |  WebIntentOS  |  Dec 2026

Built by: Deekshitha
```

**Font:** White, clean sans-serif
**Bottom left:** Small text — mediintent.vercel.app

---

---

# SLIDE 2 — THE PROBLEM

**Title:** The Problem With Hospital Admin Today

**Left side — big number:**
```
        40
      clicks
  to book follow-ups
   for 10 patients
```
*( big, red-ish colour )*

**Right side — the steps list:**
```
  Every morning a nurse has to:

  1.  Open the patients list
  2.  Filter by condition
  3.  Filter by discharge date
  4.  Look at each patient one by one
  5.  Open doctor's calendar
  6.  Find a free slot
  7.  Book the appointment
  8.  Go back and repeat for next patient
  9.  Open notifications
  10. Send message to each doctor
  
  ×10 patients = 40 clicks, 2 minutes
  Every. Single. Day.
```

**Bottom quote:**
> *"There has to be a better way."*

---

---

# SLIDE 3 — THE SOLUTION (THE AHA MOMENT)

**Background:** Slightly lighter dark
**Center of slide — large text:**

```
           Instead of this...

    Filter → Click → Check → Book →
      Go back → Repeat × 10 → Notify



               Just say this:


  "Schedule follow-ups for all diabetic
   patients discharged last week and
        notify their doctors"
```

**Arrow pointing down:**

```
              ↓  9 seconds  ↓

         ✓ 10 patients scheduled
         ✓ Doctors notified
         ✓ Full audit trail recorded
         ✓ Fully reversible
```

**Bottom tag:** `That's MediIntent.`

---

---

# SLIDE 4 — HOW IT WORKS (SIMPLE FLOW)

**Title:** From One Sentence to 10 Bookings

**Flow diagram — left to right, 5 boxes with arrows:**

```
  [ You type ]  →  [ AI plans it ]  →  [ You approve ]  →  [ App executes ]  →  [ Done ]
  
  One sentence     5-step workflow     Dry-run preview    Navigates, filters,    10 patients
                   in 1.2 seconds      with permission    selects, books,        scheduled
                                       checks shown       notifies automatically  in 9 sec
```

**Below each box — small detail text:**

- Box 1: *Groq AI understands natural language*
- Box 2: *Plan shown before anything runs*
- Box 3: *Role-based: Doctor / Nurse / Intern*
- Box 4: *Real state changes — not simulated*
- Box 5: *Audit trail + one-click undo*

---

---

# SLIDE 5 — LIVE DEMO SCREENSHOTS

**Title:** Watch It Work

**Layout — 2 screenshots side by side:**

**Left image label:** Before — 40 patients, nothing filtered
**Right image label:** After — 10 patients selected, all Scheduled ✓

*( use actual screenshots from your app )*

**Below the images:**

```
  The blue dot = AI cursor moving row by row in real time
  Every badge flips from grey "None" to green "Scheduled"
  This is not an animation — this is the actual app state changing
```

---

---

# SLIDE 6 — WHAT MAKES IT DIFFERENT

**Title:** This Is Not a Chatbot

**Two columns:**

**LEFT — What everyone else built:**
```
  ❌  Chatbot on the side
  ❌  AI suggests what to do
  ❌  User still clicks manually
  ❌  No real state change
  ❌  No undo
  ❌  No audit trail
  ❌  No permission control
```

**RIGHT — What MediIntent does:**
```
  ✅  AI drives the actual app
  ✅  Real navigation, real filters
  ✅  Real appointments booked
  ✅  Animated cursor on actual rows
  ✅  One-click undo for entire batch
  ✅  Full audit log with JSON export
  ✅  3 role levels with per-step checks
```

**Bottom line — big and bold:**
> **The intent layer drives the SAME actions a human would click.**

---

---

# SLIDE 7 — PERMISSION ENGINE

**Title:** Role-Based Access Control — Built In

**Three columns:**

```
     DOCTOR              NURSE               INTERN
       👨‍⚕️                 👩‍⚕️                  🏥

  ✅ Navigate         ✅ Navigate          ✅ Navigate
  ✅ Filter           ✅ Filter            ✅ Filter
  ✅ Select           ✅ Select            ✅ Select
  ✅ Book appts       ✅ Book appts        ❌ Book appts
  ✅ Reassign         ❌ Reassign          ❌ Reassign
  ✅ Notify           ✅ Notify            ❌ Notify
  ✅ Undo batch       ✅ Undo batch        ❌ Undo batch
```

**Below table:**
```
  When a step is blocked → plain language explanation + suggested fix
  
  Example: "Blocked: Nurse role lacks permission for reassignDoctor.
            Requires Doctor. → Switch to Doctor role to reassign."
```

---

---

# SLIDE 8 — FAILURE HANDLING

**Title:** It Doesn't Crash. It Asks.

**Scenario box:**
```
  Scenario: Dr. Rao only has 2 free slots.
            But 5 patients are assigned to him.
```

**Flow:**
```
  Booking 1 → ✅  Booking 2 → ✅  Booking 3 → ❌ No free slots
  
                        ↓
  
       System pauses. Clarification card appears:
  
  ┌─────────────────────────────────────────────────┐
  │  Dr. Rao has no free slots.                      │
  │  Move 3 remaining patients to Dr. Anita Mehta?   │
  │                                                   │
  │   [ Yes, move to Dr. Mehta ]  [ No, skip them ]  │
  └─────────────────────────────────────────────────┘
  
                        ↓
  
       Remaining patients reassigned + booked ✅
       All 10 patients scheduled ✅
```

**Bottom note:**
> *Retry once automatically before asking. Nurse cannot approve reassign — blocked with explanation.*

---

---

# SLIDE 9 — ALL FEATURES

**Title:** Everything MediIntent Can Do

**Three columns — no icons needed, just clean bullet points:**

**COLUMN 1 — Core AI**
```
  Groq AI intent planner
  Rule-based offline fallback
  Typo correction (typoid → Typhoid)
  Hindi + Telugu + Hinglish support
  Voice input (mic button)
  Autocomplete suggestions
  Intent history (re-run past queries)
```

**COLUMN 2 — Execution**
```
  Animated AI cursor on rows
  Dry-run preview before execution
  Per-step permission pre-checks
  Retry + clarification on failure
  What-If simulation mode
  One-click undo entire batch
  Live click-savings counter
```

**COLUMN 3 — Data & UI**
```
  Patient timeline drawer
  HbA1c risk colour badges
  CSV upload → auto-select patients
  Bulk book / reassign / notify
  Per-patient booking modal
  Appointments page with cancel
  Audit log with JSON export
```

---

---

# SLIDE 10 — TECH STACK

**Title:** Built With

**Clean grid — 3×3:**

```
  React 18        Vite            TypeScript
  
  Tailwind CSS    Zustand         Framer Motion
  
  Groq AI         Web Speech API  Vercel
```

**Below grid — one line each:**

```
  No backend.  No database.  Runs entirely in the browser.
  
  Synthetic patient data — no real patient information used.
  
  API key fallback — works offline with rule-based planner.
```

---

---

# SLIDE 11 — REQUIREMENT MAPPING

**Title:** Every SNH-WD-05 Requirement — Delivered

**Table:**

| Requirement | How MediIntent Does It |
|-------------|------------------------|
| Intent interpretation | Groq AI + rule-based fallback + typo correction + multilingual |
| Workflow generation | 5-step typed plan with dry-run preview and confidence score |
| Permission validation | Doctor / Nurse / Intern — checked per step, before and during execution |
| Application execution | 8 reversible actions drive real UI — navigation, filters, bookings, notifications |
| State verification | verify() on every action — "Verified: 10 patients selected" shown in plan |
| Failure handling | Retry → clarification card → reassign → continue. Never silently fails. |
| Action history | Audit log with timestamp, role, source, batch ID, JSON export, undo |

---

---

# SLIDE 12 — IMPACT

**Title:** The Numbers

**Three big numbers — centered:**

```
         40              9 sec            1
      
   manual clicks      to complete      sentence
   to book 10          the same          to do
   appointments         workflow        it all
```

**Below — impact statement:**

```
  Every doctor in India sees 20-100 patients a day.
  Every follow-up takes 40 clicks manually.
  
  MediIntent reduces that to 1 sentence.
  
  That's not a demo feature. That's real time saved, every day.
```

---

---

# SLIDE 13 — FINAL SLIDE

**Background:** Same dark navy as title slide

**Center:**

```
              MediIntent

         Intent interpretation ✓
         Workflow generation ✓
         Permission validation ✓
         Application execution ✓
         State verification ✓
         Failure handling ✓
         Action history ✓

    All 7 requirements. Working live.


         mediintent.vercel.app

    github.com/deekshitha875/mediintent


         "From 40 clicks to 1 sentence."
```

---

---

# PPT DESIGN GUIDELINES

**Theme:** Dark navy (#0f172a) background, white text, blue accents (#3b82f6 / #22d3ee)

**Fonts:**
- Headings: Inter Bold or Poppins Bold — 32-40px
- Body: Inter Regular — 18-22px
- Code/mono: JetBrains Mono — 16px

**What to avoid:**
- No clip art
- No stock photos
- No gradient overload
- No bullet point walls
- No more than 5-6 lines of text per slide

**What makes it look human-made:**
- Use actual screenshots from your app (Slide 5)
- Keep spacing generous — don't fill every inch
- Use numbers and facts, not adjectives
- The flow diagram (Slide 4) hand-drawn style in Canva looks better than perfect boxes

**Total slides:** 13

**Recommended tool:** Canva → Dark Business Presentation template → customise colours

---

# SLIDE ORDER SUMMARY

1. Title — MediIntent
2. The Problem — 40 clicks
3. The Solution — one sentence
4. How It Works — 5-step flow
5. Screenshots — Before / After
6. What Makes It Different — vs chatbot
7. Permission Engine — 3 roles table
8. Failure Handling — Dr. Rao scenario
9. All Features — 3 columns
10. Tech Stack — grid
11. Requirement Mapping — table
12. Impact — 3 big numbers
13. Final — all 7 requirements, live link
