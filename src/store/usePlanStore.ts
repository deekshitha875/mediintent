import { create } from 'zustand';
import type { Plan, PlanStep } from '../planner/types';
import type { PlannerMode } from '../planner/geminiPlanner';

export type ExecutionPhase =
  | 'idle'
  | 'planning'
  | 'dry-run'
  | 'running'
  | 'clarifying'
  | 'done'
  | 'error';

export type ClarificationCard = {
  stepId: string;
  question: string;
  yesLabel: string;
  noLabel: string;
  onYes: () => void;
  onNo: () => void;
};

export type SummaryData = {
  stepsRun: number;
  stepsBlocked: number;
  stepsFailed: number;
  patientsScheduled: number;
  elapsedSec: number;
  batchId: string;
  manualClicks: number;
  whatIf?: boolean;
};

export type IntentHistoryItem = {
  id: string;
  text: string;
  ts: number;
  patientsScheduled: number;
};

type PlanStore = {
  phase: ExecutionPhase;
  plan: Plan | null;
  batchId: string | null;
  highlightedPatientId: string | null;
  clarification: ClarificationCard | null;
  summary: SummaryData | null;
  explainStep: PlanStep | null;
  plannerMode: PlannerMode;
  demoText: string;
  plannerResponseMs: number | null;   // Idea 14: Groq response time
  whatIfMode: boolean;                 // Idea 13: simulation mode
  intentHistory: IntentHistoryItem[]; // Idea 9: intent history

  setPlan: (plan: Plan) => void;
  setPhase: (phase: ExecutionPhase) => void;
  updateStep: (stepId: string, patch: Partial<PlanStep>) => void;
  setBatchId: (id: string) => void;
  setHighlight: (patientId: string | null) => void;
  setClarification: (card: ClarificationCard | null) => void;
  setSummary: (s: SummaryData | null) => void;
  setExplainStep: (step: PlanStep | null) => void;
  setPlannerMode: (mode: PlannerMode) => void;
  setDemoText: (t: string) => void;
  setPlannerResponseMs: (ms: number | null) => void;
  setWhatIfMode: (on: boolean) => void;
  addIntentHistory: (item: IntentHistoryItem) => void;
  clearIntentHistory: () => void;
  reset: () => void;
};

export const usePlanStore = create<PlanStore>((set) => ({
  phase: 'idle',
  plan: null,
  batchId: null,
  highlightedPatientId: null,
  clarification: null,
  summary: null,
  explainStep: null,
  plannerMode: 'offline',
  demoText: '',
  plannerResponseMs: null,
  whatIfMode: false,
  intentHistory: [],

  setPlan: (plan) => set({ plan }),
  setPhase: (phase) => set({ phase }),
  setBatchId: (id) => set({ batchId: id }),
  setHighlight: (id) => set({ highlightedPatientId: id }),
  setClarification: (card) => set({ clarification: card }),
  setSummary: (s) => set({ summary: s }),
  setExplainStep: (step) => set({ explainStep: step }),
  setPlannerMode: (mode) => set({ plannerMode: mode }),
  setDemoText: (t) => set({ demoText: t }),
  setPlannerResponseMs: (ms) => set({ plannerResponseMs: ms }),
  setWhatIfMode: (on) => set({ whatIfMode: on }),
  addIntentHistory: (item) =>
    set((s) => ({
      intentHistory: [item, ...s.intentHistory.filter(i => i.text !== item.text)].slice(0, 10),
    })),
  clearIntentHistory: () => set({ intentHistory: [] }),

  updateStep: (stepId, patch) =>
    set((s) => {
      if (!s.plan) return s;
      return {
        plan: {
          ...s.plan,
          steps: s.plan.steps.map((st) =>
            st.id === stepId ? { ...st, ...patch } : st,
          ),
        },
      };
    }),

  reset: () =>
    set({
      phase: 'idle',
      plan: null,
      batchId: null,
      highlightedPatientId: null,
      clarification: null,
      summary: null,
      explainStep: null,
      demoText: '',
      plannerResponseMs: null,
      // keep plannerMode, whatIfMode, intentHistory across resets
    }),
}));
