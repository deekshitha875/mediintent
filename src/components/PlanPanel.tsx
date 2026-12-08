import { motion } from 'framer-motion';
import { useRef, useState, useEffect } from 'react';
import {
  CheckCircle2, XCircle, Lock, Clock, Loader2, SkipForward,
  Undo2, X, Info, PlayCircle, ChevronLeft,
} from 'lucide-react';
import { usePlanStore } from '../store/usePlanStore';
import { useStore } from '../store/useStore';
import { checkPermission } from '../permissions/engine';
import { executePlan } from '../executor/executePlan';
import { runAction } from '../actions/runAction';
import type { PlanStep } from '../planner/types';

// ── Helpers ───────────────────────────────────────────────────────────────────
function StepIcon({ status }: { status: PlanStep['status'] }) {
  if (status === 'success') return <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />;
  if (status === 'failed')  return <XCircle       className="w-4 h-4 text-red-500 flex-shrink-0" />;
  if (status === 'blocked') return <Lock          className="w-4 h-4 text-amber-500 flex-shrink-0" />;
  if (status === 'running') return <Loader2       className="w-4 h-4 text-blue-500 animate-spin flex-shrink-0" />;
  if (status === 'skipped') return <SkipForward   className="w-4 h-4 text-slate-300 flex-shrink-0" />;
  return <Clock className="w-4 h-4 text-slate-400 flex-shrink-0" />;
}

function statusBg(status: PlanStep['status']) {
  if (status === 'success') return 'border-emerald-200 bg-emerald-50/60';
  if (status === 'failed')  return 'border-red-200 bg-red-50/60';
  if (status === 'blocked') return 'border-amber-200 bg-amber-50/60';
  if (status === 'running') return 'border-blue-300 bg-blue-50/60';
  if (status === 'skipped') return 'border-slate-100 bg-slate-50/40 opacity-50';
  return 'border-slate-200 bg-white';
}

function paramSummary(params: Record<string, unknown>): string {
  const skip = ['_expand'];
  return Object.entries(params)
    .filter(([k]) => !skip.includes(k))
    .map(([k, v]) => Array.isArray(v) ? `${k}:[${(v as unknown[]).length}]` : `${k}:${String(v)}`)
    .join(' · ') || '—';
}

function PermPill({ action }: { action: string }) {
  const { currentRole } = useStore();
  const perm = checkPermission(action, currentRole);
  if (perm.allowed) {
    return <span className="text-xs text-emerald-600 font-medium flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />allowed</span>;
  }
  return (
    <span className="text-xs text-amber-600 font-medium flex items-center gap-1" title={perm.reason}>
      <Lock className="w-3 h-3" />blocked
    </span>
  );
}

// ── Step node ─────────────────────────────────────────────────────────────────
function StepNode({ step, index, isDryRun }: { step: PlanStep; index: number; isDryRun: boolean }) {
  const { setExplainStep } = usePlanStore();
  const showInfo = step.status === 'blocked' || step.status === 'failed';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.04 }}
      className={`rounded-xl border p-3 flex flex-col gap-1.5 ${statusBg(step.status)}`}
    >
      <div className="flex items-start gap-2">
        <span className="text-xs text-slate-400 font-mono w-5 flex-shrink-0 mt-0.5">{index + 1}</span>
        <StepIcon status={step.status} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-slate-700">{step.action}</span>
            {isDryRun && <PermPill action={step.action} />}
          </div>
          <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{step.reason}</p>
          <p className="text-xs text-slate-400 font-mono mt-1 truncate">{paramSummary(step.params)}</p>
        </div>
        {showInfo && (
          <button onClick={() => setExplainStep(step)} className="flex-shrink-0 mt-0.5 text-slate-400 hover:text-slate-600">
            <Info className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {step.error && (
        <p className="text-xs text-red-600 pl-7 leading-relaxed">{step.error}</p>
      )}
      {step.status === 'success' && step.verifiedMsg && (
        <p className="text-xs text-emerald-600 pl-7 leading-relaxed font-medium">
          ✓ Verified: {step.verifiedMsg}
        </p>
      )}
    </motion.div>
  );
}

// ── Clarification card ────────────────────────────────────────────────────────
function ClarificationCard() {
  const { clarification } = usePlanStore();
  if (!clarification) return null;
  return (
    <div className="rounded-xl border-2 border-blue-300 bg-blue-50 p-4 flex flex-col gap-3">
      <p className="text-sm font-semibold text-blue-800">{clarification.question}</p>
      <div className="flex gap-2">
        <button
          onClick={clarification.onYes}
          className="flex-1 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
        >
          {clarification.yesLabel}
        </button>
        <button
          onClick={clarification.onNo}
          className="flex-1 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
        >
          {clarification.noLabel}
        </button>
      </div>
    </div>
  );
}

// ── Summary card ──────────────────────────────────────────────────────────────
function SummaryCard({ onUndo, onReset }: { onUndo: () => void; onReset: () => void }) {
  const { summary, batchId } = usePlanStore();
  if (!summary) return null;

  // Record into intent history
  useEffect(() => {
    const { plan, addIntentHistory } = usePlanStore.getState();
    if (plan && !summary.whatIf) {
      addIntentHistory({
        id: batchId ?? Date.now().toString(),
        text: plan.intent,
        ts: Date.now(),
        patientsScheduled: summary.patientsScheduled,
      });
    }
  }, []);

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <p className="text-sm font-bold text-slate-800">
          {summary.whatIf ? '⚗ Simulation Complete (no changes saved)' : 'Execution Complete'}
        </p>
        {summary.whatIf && <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full border border-purple-200 font-medium">What-If</span>}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Metric label="Steps run"      value={summary.stepsRun}         color="text-emerald-600" />
        <Metric label="Blocked"        value={summary.stepsBlocked}     color="text-amber-600" />
        <Metric label="Failed"         value={summary.stepsFailed}      color="text-red-500" />
        <Metric label="Scheduled"      value={summary.patientsScheduled} color="text-blue-600" />
        <Metric label="Time"           value={`${summary.elapsedSec}s`}  color="text-slate-600" />
      </div>
      {/* Impact badge */}
      <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-800">
        <span className="font-bold">Manual: ~{summary.manualClicks} clicks, ~{Math.ceil(summary.manualClicks * 4 / 60)} min</span>
        <span className="mx-2 text-blue-400">vs</span>
        <span className="font-bold text-blue-700">MediIntent: 1 sentence, {summary.elapsedSec}s</span>
      </div>
      <div className="flex gap-2">
        <button onClick={onUndo} className="flex items-center gap-1.5 flex-1 justify-center py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors">
          <Undo2 className="w-3.5 h-3.5" />Undo all
        </button>
        <button
          onClick={() => {
            const url = `${window.location.origin}${window.location.pathname}?batch=${summary.batchId}`;
            navigator.clipboard.writeText(url).then(() => alert('Link copied to clipboard!'));
          }}
          className="px-3 py-2 rounded-lg border border-slate-200 text-slate-500 text-sm font-semibold hover:bg-slate-50 transition-colors"
          title="Copy shareable link to this batch"
        >
          🔗
        </button>
        <button onClick={onReset} className="flex-1 py-2 rounded-lg bg-slate-100 text-slate-600 text-sm font-semibold hover:bg-slate-200 transition-colors">
          Close
        </button>
      </div>
    </div>
  );
}

function Metric({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-slate-400">{label}</span>
      <span className={`text-sm font-bold ${color}`}>{value}</span>
    </div>
  );
}

// ── Explain drawer ────────────────────────────────────────────────────────────
function ExplainDrawer() {
  const { explainStep, setExplainStep } = usePlanStore();
  const { currentRole } = useStore();
  if (!explainStep) return null;

  const isBlocked = explainStep.status === 'blocked';

  // Build a plain-language suggestion
  let suggestion = '';
  if (isBlocked) {
    if (explainStep.action === 'reassignDoctor')
      suggestion = 'Switch to Doctor role to perform reassignment, or skip this step.';
    else if (explainStep.action === 'bookAppointment' || explainStep.action === 'sendNotification')
      suggestion = 'Switch to Doctor or Nurse role to perform this action.';
    else
      suggestion = 'This action requires elevated permissions. Switch to a higher role.';
  } else if (explainStep.status === 'failed') {
    if (explainStep.error?.includes('no free slots'))
      suggestion = 'All slots for this doctor are full. Approve the reassignment to Dr. Mehta, or book manually from the Doctors page.';
    else
      suggestion = 'Check the error above and try again, or use manual booking from the Patients page.';
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col gap-3 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-bold text-slate-800">
          {isBlocked ? '🔒 Why was this blocked?' : '⚠️ Why did this fail?'}
        </p>
        <button onClick={() => setExplainStep(null)} className="text-slate-400 hover:text-slate-600">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col gap-2 text-xs">
        <div className="flex gap-2">
          <span className="text-slate-400 w-16 flex-shrink-0">Action</span>
          <span className="font-mono font-semibold text-slate-700">{explainStep.action}</span>
        </div>
        <div className="flex gap-2">
          <span className="text-slate-400 w-16 flex-shrink-0">Your role</span>
          <span className={`font-semibold ${
            currentRole === 'Doctor' ? 'text-blue-600'
            : currentRole === 'Nurse' ? 'text-emerald-600'
            : 'text-amber-600'
          }`}>{currentRole}</span>
        </div>
        <div className="flex gap-2">
          <span className="text-slate-400 w-16 flex-shrink-0">Reason</span>
          <span className="text-slate-600 leading-relaxed">{explainStep.error ?? 'Unknown error'}</span>
        </div>
        {suggestion && (
          <div className="mt-1 rounded-lg bg-blue-50 border border-blue-100 px-3 py-2 text-blue-700 leading-relaxed">
            💡 {suggestion}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Planning shimmer ─────────────────────────────────────────────────────────
function PlanningShimmer() {
  return (
    <motion.aside
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 380, opacity: 1 }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      className="w-[380px] flex-shrink-0 bg-white border-l border-slate-200 flex flex-col overflow-hidden"
      style={{ minWidth: 380 }}
    >
      <div className="px-4 py-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />
          <p className="text-sm font-bold text-slate-800">Understanding your request…</p>
        </div>
        <p className="text-xs text-slate-400 mt-1 ml-6">Groq AI is planning your workflow</p>
      </div>
      <div className="flex-1 px-4 py-3 flex flex-col gap-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border border-slate-100 p-3 flex flex-col gap-2 animate-pulse">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 rounded-full bg-slate-200" />
              <div className="h-3 bg-slate-200 rounded flex-1" style={{ width: `${60 + i * 8}%` }} />
            </div>
            <div className="h-2.5 bg-slate-100 rounded ml-7" style={{ width: `${50 + i * 5}%` }} />
          </div>
        ))}
      </div>
    </motion.aside>
  );
}

// ── Main exported component ────────────────────────────────────────────────────
export default function PlanPanel() {
  const {
    phase, plan, clarification, summary, explainStep,
    reset, batchId,
  } = usePlanStore();
  const { resetDemo } = useStore();
  const approveRef = useRef(false);
  const [collapsed, setCollapsed] = useState(false);

  // Fix 1: reset the guard whenever a new dry-run starts
  useEffect(() => {
    if (phase === 'dry-run') {
      approveRef.current = false;
    }
  }, [phase]);

  if (phase === 'idle') return null;
  if (phase === 'planning') return <PlanningShimmer />;

  const steps    = plan?.steps ?? [];
  const isDryRun = phase === 'dry-run';
  const isRunning = phase === 'running' || phase === 'clarifying';

  async function handleApprove() {
    if (approveRef.current || !plan) return;
    approveRef.current = true;
    try { await executePlan(plan); }
    finally { approveRef.current = false; }  // always reset so next run works
  }

  function handleUndoAll() {
    if (batchId) runAction('undoBatch', { batchId }, `UNDO-${batchId}`);
    reset();
  }

  function handleReset() {
    reset();
    resetDemo();
  }

  return (
    <motion.aside
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: collapsed ? 44 : 380, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ type: 'spring', damping: 28, stiffness: 260 }}
      className="flex-shrink-0 bg-white border-l border-slate-200 flex flex-col overflow-hidden"
      style={{ minWidth: collapsed ? 44 : 380 }}
    >
      {collapsed ? (
        /* Collapsed view — thin tab */
        <button onClick={() => setCollapsed(false)} title="Expand plan panel"
          className="flex-1 flex flex-col items-center justify-start pt-4 gap-3 text-blue-600 hover:bg-blue-50 transition-colors w-full px-2">
          <ChevronLeft className="w-4 h-4 rotate-180 flex-shrink-0" />
          <span className="text-xs font-bold text-blue-600 tracking-wider" style={{ writingMode: 'vertical-rl' }}>PLAN</span>
        </button>
      ) : (<>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-slate-800">
            {isDryRun ? '📋 Plan Preview — Review & Approve' : isRunning ? '⚡ Executing…' : '✅ Complete'}
          </p>
          {plan && (
            <p className="text-xs text-slate-400 mt-0.5 truncate max-w-[220px]" title={plan.intent}>
              "{plan.intent.length > 44 ? plan.intent.slice(0, 42) + '…' : plan.intent}"
            </p>
          )}
        </div>
        <div className="flex items-center gap-0.5 flex-shrink-0">
          <button onClick={() => setCollapsed(true)} title="Collapse panel"
            className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100">
            <ChevronLeft className="w-4 h-4" />
          </button>
          {!isRunning && (
            <button onClick={reset}
              className="text-slate-400 hover:text-slate-600 transition-colors p-1.5 rounded-lg hover:bg-slate-100">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Approve & Run — prominent at top of body, only in dry-run */}
      {isDryRun && !clarification && steps.length > 0 && (
        <div className="px-4 pt-3 pb-2 bg-blue-50 border-b border-blue-100">
          <button
            onClick={handleApprove}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors shadow-sm"
          >
            <PlayCircle className="w-4 h-4" />
            Approve & Run — Execute this plan
          </button>
          <p className="text-xs text-blue-500 text-center mt-1.5">Review steps below, then click to execute</p>
        </div>
      )}

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">

        {/* Clarification card (top priority) */}
        {clarification && <ClarificationCard />}

        {/* Explain-why drawer */}
        {explainStep && <ExplainDrawer />}

        {/* Steps */}
        {steps.map((step, i) => (
          <StepNode key={step.id} step={step} index={i} isDryRun={isDryRun} />
        ))}

        {/* Empty state for clarify-only */}
        {steps.length === 0 && !clarification && (
          <p className="text-sm text-slate-400 text-center py-8">Waiting for clarification…</p>
        )}

        {/* Summary */}
        {phase === 'done' && summary && (
          <SummaryCard onUndo={handleUndoAll} onReset={handleReset} />
        )}
      </div>

      {/* Footer — Cancel only in dry-run (Approve is at top) */}
      {isDryRun && !clarification && steps.length > 0 && (
        <div className="border-t border-slate-100 px-4 py-2 flex gap-2">
          <button
            onClick={reset}
            className="w-full px-4 py-2 rounded-xl border border-slate-200 text-slate-500 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      )}
      </>)}
    </motion.aside>
  );
}
