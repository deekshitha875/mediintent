/**
 * Demo Mode — guided scenario cards with typewriter effect.
 * Resets data, sets role, types intent, then stops at "Approve & Run".
 */
import { useState, useRef } from 'react';
import { PlayCircle, X, RotateCcw } from 'lucide-react';
import { useStore } from '../store/useStore';
import { usePlanStore } from '../store/usePlanStore';
import { planIntentWithGemini } from '../planner/geminiPlanner';
import { isPlan, isClarification } from '../planner/types';
import type { Role } from '../store/useStore';

type Scenario = {
  id: number;
  title: string;
  role: Role;
  intent: string;
  notes: string;
};

const SCENARIOS: Scenario[] = [
  {
    id: 1,
    title: 'Doctor: full run with failure & recovery',
    role: 'Doctor',
    intent: 'Schedule follow-ups for all diabetic patients discharged last week and notify their doctors',
    notes: 'Dr. Rao runs out of slots — a clarification card appears. Click "Yes, move to Dr. Anita Mehta" then Undo all at the end.',
  },
  {
    id: 2,
    title: 'Nurse: partial block',
    role: 'Nurse',
    intent: 'Schedule follow-ups for all diabetic patients discharged last week and notify their doctors',
    notes: 'The reassignDoctor step will show blocked (amber). Click the ⓘ icon to open Explain-Why.',
  },
  {
    id: 3,
    title: 'Intern: fully blocked',
    role: 'Intern',
    intent: 'Schedule follow-ups for all diabetic patients discharged last week and notify their doctors',
    notes: 'Every write step shows "blocked" in the dry-run. Nothing executes.',
  },
  {
    id: 4,
    title: 'Ambiguous request → clarification',
    role: 'Doctor',
    intent: 'Book follow-ups',
    notes: 'Intent is too vague — a clarification question appears with two options. Choose one to continue.',
  },
  {
    id: 5,
    title: 'Typo tolerance',
    role: 'Doctor',
    intent: 'show me patients with typoid',
    notes: 'AI planner corrects "typoid" to "Typhoid" and filters correctly.',
  },
  {
    id: 6,
    title: 'Manual vs AI comparison',
    role: 'Doctor',
    intent: 'Schedule follow-ups for all diabetic patients discharged last week and notify their doctors',
    notes: 'After running, the summary card shows "Manual: ~N clicks vs MediIntent: 1 sentence". Scroll to the summary.',
  },
];

type Props = {
  onClose: () => void;
};

export default function DemoMode({ onClose }: Props) {
  const [activeId, setActiveId]   = useState<number | null>(null);
  const [typing, setTyping]       = useState(false);
  const [typedText, setTypedText] = useState('');
  const typeRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeRef = useRef(onClose);
  useEffect(() => { closeRef.current = onClose; }, [onClose]);

  const { setRole, resetDemo } = useStore();
  const { setPlan, setPhase, reset: resetPlan, setPlannerMode, setDemoText } = usePlanStore();

  async function runScenario(s: Scenario) {
    if (typing) return;
    setActiveId(s.id);

    // 1. Reset everything
    resetPlan();
    resetDemo();
    setRole(s.role);
    setDemoText('');

    // 2. Close modal first so user sees the textarea fill
    closeRef.current();

    // 3. Typewriter effect into IntentBar via store
    setTyping(true);
    setTypedText('');
    let i = 0;
    await new Promise<void>(resolve => {
      function step() {
        const partial = s.intent.slice(0, i + 1);
        setTypedText(partial);
        setDemoText(partial);
        i++;
        if (i < s.intent.length) {
          typeRef.current = setTimeout(step, 22);
        } else {
          resolve();
        }
      }
      step();
    });
    setTyping(false);

    // 3. Plan (stop at dry-run so presenter clicks Approve)
    setPhase('planning');
    try {
      const { result, mode } = await planIntentWithGemini(s.intent);
      setPlannerMode(mode);
      if (isPlan(result)) {
        setPlan(result);
        setPhase('dry-run');
      } else if (isClarification(result)) {
        setPlan({ id: 'CLARIFY', intent: s.intent, steps: [] });
        setPhase('dry-run');
        usePlanStore.getState().setClarification({
          stepId: 'intent',
          question: result.question,
          yesLabel: result.options[0]?.label ?? 'Option 1',
          noLabel:  result.options[1]?.label ?? 'Option 2',
          onYes: async () => {
            usePlanStore.getState().setClarification(null);
            const { planIntent: hcp } = await import('../planner/hardcodedPlans');
            const fb = hcp(s.intent);
            if (isPlan(fb)) { setPlan(fb); setPhase('dry-run'); }
          },
          onNo: async () => {
            usePlanStore.getState().setClarification(null);
            const { planIntent: hcp } = await import('../planner/hardcodedPlans');
            const fb = hcp(s.intent);
            if (isPlan(fb)) { setPlan(fb); setPhase('dry-run'); }
          },
        });
      } else {
        resetPlan();
      }
    } catch {
      resetPlan();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl border border-slate-200 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-800">Demo Mode</h2>
            <p className="text-xs text-slate-500 mt-0.5">Pick a scenario — it resets the data, sets the role, and types the intent for you.</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
        </div>

        {/* Step counter */}
        {activeId && (
          <div className="px-6 py-2 bg-blue-50 border-b border-blue-100 flex items-center gap-2">
            <span className="text-xs font-semibold text-blue-700">Active: Scenario {activeId}</span>
            <button
              onClick={() => { resetPlan(); resetDemo(); setActiveId(null); setTypedText(''); }}
              className="ml-auto flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700"
            >
              <RotateCcw className="w-3 h-3" />Reset
            </button>
          </div>
        )}

        {/* Scenarios */}
        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-3">
          {SCENARIOS.map(s => (
            <div
              key={s.id}
              className={`rounded-xl border p-4 flex flex-col gap-2 transition-all ${
                activeId === s.id
                  ? 'border-blue-400 bg-blue-50/60'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-slate-400">#{s.id}</span>
                    <span className="text-sm font-semibold text-slate-800">{s.title}</span>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                      s.role === 'Doctor' ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : s.role === 'Nurse' ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}>{s.role}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 italic">"{s.intent}"</p>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">📢 {s.notes}</p>
                </div>
                <button
                  onClick={() => runScenario(s)}
                  disabled={typing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-40 flex-shrink-0 transition-colors"
                >
                  <PlayCircle className="w-3.5 h-3.5" />Run
                </button>              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
