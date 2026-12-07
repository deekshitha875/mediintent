import { useStore } from '../store/useStore';
import type { Plan, PlanResult } from './types';

let _planCounter = 0;
function pid() { return `PLAN-${String(++_planCounter).padStart(4, '0')}`; }
let _stepCounter = 0;
function sid() { return `S${String(++_stepCounter).padStart(3, '0')}`; }

// ── HERO PLAN ─────────────────────────────────────────────────────────────────
// "Schedule follow-ups for all diabetic patients discharged last week and notify doctors"
// Steps expand dynamically at approval time (we need to know actual patient IDs),
// but we build a template plan here — the executor expands booking steps from
// the selected patients at run time.
function heroIntentPlan(intent: string): Plan {
  return {
    id: pid(),
    intent,
    steps: [
      {
        id: sid(), action: 'openPage',
        params: { page: 'Patients' },
        reason: 'Navigate to the Patients page',
        status: 'pending',
      },
      {
        id: sid(), action: 'filterPatients',
        params: { condition: 'Diabetes', dischargeWithinDays: 7 },
        reason: 'Filter to diabetic patients discharged in the last 7 days',
        status: 'pending',
      },
      {
        id: sid(), action: 'selectPatients',
        params: { mode: 'allFiltered' },
        reason: 'Select all matching patients',
        status: 'pending',
      },
      // bookAppointment steps are generated dynamically in the executor after selectPatients runs.
      // A single placeholder step signals the executor to expand:
      {
        id: sid(), action: 'bookAppointment',
        params: { _expand: 'selectedPatients', doctorId: '_patientDoctor' },
        reason: 'Book a follow-up appointment for each selected patient with their assigned doctor',
        status: 'pending',
      },
      {
        id: sid(), action: 'sendNotification',
        params: { _expand: 'involvedDoctors', message: 'Follow-up appointments have been scheduled for your diabetic patients discharged last week.' },
        reason: 'Notify each involved doctor',
        status: 'pending',
      },
    ],
  };
}

// ── DISCHARGED THIS WEEK ──────────────────────────────────────────────────────
function dischargedThisWeekPlan(intent: string): Plan {
  return {
    id: pid(),
    intent,
    steps: [
      {
        id: sid(), action: 'openPage',
        params: { page: 'Patients' },
        reason: 'Navigate to Patients page',
        status: 'pending',
      },
      {
        id: sid(), action: 'filterPatients',
        params: { dischargeWithinDays: 7 },
        reason: 'Show all patients discharged within the last 7 days',
        status: 'pending',
      },
    ],
  };
}

// ── CLARIFICATION ────────────────────────────────────────────────────────────
export const CLARIFICATION_OPTIONS: Record<string, (intent: string) => Plan> = {
  'diabetic-7d': (intent) => heroIntentPlan(intent),
  'all-7d': (intent) => ({
    id: pid(),
    intent,
    steps: [
      { id: sid(), action: 'openPage', params: { page: 'Patients' }, reason: 'Go to Patients', status: 'pending' },
      { id: sid(), action: 'filterPatients', params: { dischargeWithinDays: 7 }, reason: 'Show all patients discharged last 7 days', status: 'pending' },
      { id: sid(), action: 'selectPatients', params: { mode: 'allFiltered' }, reason: 'Select all filtered patients', status: 'pending' },
      { id: sid(), action: 'bookAppointment', params: { _expand: 'selectedPatients', doctorId: '_patientDoctor' }, reason: 'Book follow-ups for each selected patient', status: 'pending' },
    ],
  }),
};

// ── MAIN MATCHER ─────────────────────────────────────────────────────────────
export function planIntent(text: string): PlanResult {
  const t = text.toLowerCase().trim();

  // ── Idea 6: Hindi / Hinglish normalisation ───────────────────────────────
  // Map common Hindi/Hinglish phrases to English equivalents before matching
  const hindiMap: Array<[RegExp, string]> = [
    // Hindi/Hinglish
    [/dikhao|dikhaiye|dikhaye|show karo|list karo/gi, 'show'],
    [/discharg(?:e)?\s*hue|discharg(?:e)?\s*ho\s*gaye/gi, 'discharged'],
    [/pichle\s*hafte|last\s*hafte|pichle\s*week/gi, 'last week'],
    [/is\s*hafte|this\s*hafte/gi, 'this week'],
    [/aaj\s*ke|today\s*ke/gi, 'today'],
    [/sab\s*patients?|sabhi\s*patients?|tamam\s*patients?/gi, 'all patients'],
    [/follow.?up\s*book\s*karo|follow.?up\s*schedule\s*karo/gi, 'schedule follow-ups'],
    [/notify\s*karo|notification\s*bhejo|doctor\s*ko\s*batao/gi, 'notify doctors'],
    [/diabet(?:ic|es)?(?:\s*ke)?\s*patients?/gi, 'diabetic patients'],
    // Telugu
    [/చూపించు|చూపు|జాబితా\s*చేయి/gi, 'show'],
    [/డిశ్చార్జ్\s*అయిన|విడుదల\s*అయిన/gi, 'discharged'],
    [/గత\s*వారం|పోయిన\s*వారం/gi, 'last week'],
    [/ఈ\s*వారం/gi, 'this week'],
    [/అన్ని\s*పేషెంట్లు|అందరు\s*పేషెంట్లు/gi, 'all patients'],
    [/ఫాలో.?అప్\s*బుక్\s*చేయి|ఫాలో.?అప్\s*షెడ్యూల్\s*చేయి/gi, 'schedule follow-ups'],
    [/డాక్టర్లకు\s*నోటిఫై\s*చేయి/gi, 'notify doctors'],
    [/డయాబెటిక్\s*పేషెంట్లు|మధుమేహ\s*పేషెంట్లు/gi, 'diabetic patients'],
    // Telugu-English (Tenglish)
    [/patients?\s*ni\s*chupinchu|patients?\s*list\s*ivvu/gi, 'show patients'],
    [/discharge\s*ayina/gi, 'discharged'],
    [/follow.?up\s*book\s*cheyyandi|follow.?up\s*schedule\s*cheyyandi/gi, 'schedule follow-ups'],
    [/doctors?\s*ki\s*notify\s*cheyyandi/gi, 'notify doctors'],
    [/diabetic\s*patients?\s*ki/gi, 'diabetic patients'],
    [/[\u0C00-\u0C7F]+/g, ''],  // strip remaining Telugu script
    [/[\u0900-\u097F]+/g, ''],  // strip remaining Devanagari
  ];
  let normalised = t;
  for (const [pattern, replacement] of hindiMap) {
    normalised = normalised.replace(pattern, replacement);
  }
  const n = normalised.trim() || t; // fall back to original if normalisation strips everything

  // Hero: follow-up + diabetic
  if ((t.includes('follow-up') || t.includes('follow up') || t.includes('followup') || n.includes('follow-up') || n.includes('follow up')) &&
      (t.includes('diabet') || t.includes('sugar') || n.includes('diabet'))) {
    return heroIntentPlan(text);
  }

  // "discharged this week" / "discharged last week" without follow-up AND without condition
  if ((t.includes('discharg') || n.includes('discharg')) && !t.includes('follow') && !n.includes('follow')) {
    // Check if a condition is also mentioned — if so, include it in the filter
    const conditionKeywordsSimple: Array<[string, string]> = [
      ['diabet', 'Diabetes'], ['sugar', 'Diabetes'],
      ['hypertens', 'Hypertension'], ['heart fail', 'Heart Failure'],
      ['fracture', 'Fracture'], ['knee', 'Knee Replacement'],
      ['asthma', 'Asthma'], ['copd', 'COPD'],
      ['pneumon', 'Pneumonia'], ['typhoid', 'Typhoid'], ['typoid', 'Typhoid'], ['typhi', 'Typhoid'],
      ['dengue', 'Dengue'],
    ];
    const hit = conditionKeywordsSimple.find(([kw]) => t.includes(kw));
    if (hit) {
      return {
        id: pid(), intent: text,
        steps: [
          { id: sid(), action: 'openPage',       params: { page: 'Patients' },                           reason: 'Navigate to Patients page', status: 'pending' },
          { id: sid(), action: 'filterPatients', params: { condition: hit[1], dischargeWithinDays: 7 },   reason: `Filter ${hit[1]} patients discharged in last 7 days`, status: 'pending' },
        ],
      };
    }
    return dischargedThisWeekPlan(text);
  }

  // Condition-only: "show patients with <condition>" — no discharge window
  // Also handles common typos via levenshtein-lite matching
  const conditionKeywords: Array<[string, string]> = [
    ['diabet', 'Diabetes'], ['sugar', 'Diabetes'],
    ['hypertens', 'Hypertension'], ['bp ', 'Hypertension'],
    ['heart fail', 'Heart Failure'], ['cardiac', 'Heart Failure'],
    ['fracture', 'Fracture'], ['broken bone', 'Fracture'],
    ['knee', 'Knee Replacement'],
    ['asthma', 'Asthma'], ['wheez', 'Asthma'],
    ['copd', 'COPD'], ['emphysema', 'COPD'],
    ['pneumonia', 'Pneumonia'], ['pneumon', 'Pneumonia'],
    ['typhoid', 'Typhoid'], ['typoid', 'Typhoid'], ['typhoid', 'Typhoid'],
    ['enteric', 'Typhoid'], ['typhi', 'Typhoid'],
    ['dengue', 'Dengue'], ['dengu', 'Dengue'],
  ];
  const conditionHit = conditionKeywords.find(([kw]) => t.includes(kw));
  if (conditionHit && (t.includes('show') || t.includes('list') || t.includes('patient') || t.includes('with') || t.includes('who') || t.includes('have') || t.includes('has'))) {
    return {
      id: pid(),
      intent: text,
      steps: [
        { id: sid(), action: 'openPage',       params: { page: 'Patients' },                   reason: 'Navigate to Patients page',                                           status: 'pending' },
        { id: sid(), action: 'filterPatients', params: { condition: conditionHit[1] },          reason: `Filter patients by condition: ${conditionHit[1]}`,                    status: 'pending' },
      ],
    };
  }

  // Show patients — generic discharge window
  if (t.includes('show') || t.includes('list') || t.includes('filter')) {
    return dischargedThisWeekPlan(text);
  }

  // Ambiguous: "book follow-ups" with no specific condition or time
  if ((t.includes('follow-up') || t.includes('follow up') || t.includes('followup')) ||
      (t.includes('book') && t.includes('appoint'))) {
    return {
      needsClarification: true,
      question: 'Which patients should I schedule follow-ups for?',
      options: [
        { label: 'Diabetic patients discharged last 7 days', planKey: 'diabetic-7d' },
        { label: 'All patients discharged last 7 days', planKey: 'all-7d' },
      ],
    };
  }

  return {
    unrecognised: true,
    message: `I couldn't map "${text}" to a known workflow. Try one of the example intents below.`,
  };
}

// ── EXPAND TEMPLATE STEPS ────────────────────────────────────────────────────
// Called by the executor after selectPatients runs, to replace template steps
// with concrete per-patient / per-doctor steps.
export function expandPlanSteps(steps: Plan['steps']): Plan['steps'] {
  const store = useStore.getState();
  const selectedIds = Array.from(store.selectedPatientIds);
  const expanded: Plan['steps'] = [];

  for (const step of steps) {
    if (step.action === 'bookAppointment' && step.params._expand === 'selectedPatients') {
      // One bookAppointment step per selected patient
      for (const patientId of selectedIds) {
        const patient = store.patients.find((p) => p.id === patientId);
        const doctorId = patient?.doctorId ?? 'd1';
        expanded.push({
          id: sid(),
          action: 'bookAppointment',
          params: { patientId, doctorId },
          reason: `Book follow-up for ${patient?.name ?? patientId} with ${store.doctors.find(d => d.id === doctorId)?.name ?? doctorId}`,
          status: 'pending',
        });
      }
    } else if (step.action === 'sendNotification' && step.params._expand === 'involvedDoctors') {
      // One notification per unique doctor
      const doctorIds = [...new Set(
        selectedIds
          .map((id) => store.patients.find((p) => p.id === id)?.doctorId)
          .filter((d): d is string => !!d)
      )];
      for (const doctorId of doctorIds) {
        const doc = store.doctors.find((d) => d.id === doctorId);
        expanded.push({
          id: sid(),
          action: 'sendNotification',
          params: { doctorId, message: step.params.message as string },
          reason: `Notify ${doc?.fullName ?? doctorId} about scheduled follow-ups`,
          status: 'pending',
        });
      }
    } else {
      expanded.push(step);
    }
  }

  return expanded;
}
