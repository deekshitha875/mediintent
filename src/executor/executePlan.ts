import { useStore } from '../store/useStore';
import { usePlanStore } from '../store/usePlanStore';
import { runAction } from '../actions/runAction';
import { expandPlanSteps } from '../planner/hardcodedPlans';
import type { Plan, PlanStep } from '../planner/types';

const STEP_DELAY_MS = 700;
function delay(ms: number) { return new Promise<void>(r => setTimeout(r, ms)); }

let _batchCounter = 100;
function newBatchId() { return `BATCH-${String(++_batchCounter).padStart(4, '0')}`; }
function getStep(stepId: string): PlanStep | undefined {
  return usePlanStore.getState().plan?.steps.find(s => s.id === stepId);
}

function waitForClarification(
  stepId: string, question: string, yesLabel: string, noLabel: string,
): Promise<boolean> {
  return new Promise(resolve => {
    usePlanStore.getState().setClarification({
      stepId, question, yesLabel, noLabel,
      onYes: () => {
        usePlanStore.getState().setClarification(null);  // clear immediately
        usePlanStore.getState().setPhase('running');     // restore phase immediately
        resolve(true);
      },
      onNo: () => {
        usePlanStore.getState().setClarification(null);  // clear immediately
        usePlanStore.getState().setPhase('running');     // restore phase immediately
        resolve(false);
      },
    });
    usePlanStore.getState().setPhase('clarifying');
  });
}

export async function executePlan(inputPlan: Plan): Promise<void> {
  const { setPlan, setPhase, updateStep, setBatchId, setHighlight, setSummary } =
    usePlanStore.getState();

  // Idea 13: what-if mode — use a fake batchId so runAction skips writes
  const whatIf = usePlanStore.getState().whatIfMode;
  const batchId = whatIf ? `WHATIF-${Date.now()}` : newBatchId();
  setBatchId(batchId);
  setPhase('running');

  const startMs = Date.now();
  let stepsRun = 0, stepsBlocked = 0, stepsFailed = 0, patientsScheduled = 0;

  // Scroll to top of main content area when execution starts
  // so the AI cursor is always visible from the beginning
  const mainEl = document.querySelector('main');
  if (mainEl) mainEl.scrollTo({ top: 0, behavior: 'smooth' });
  document.documentElement.scrollTo({ top: 0, behavior: 'smooth' });

  // Track which patient IDs we intend to book so we can verify at the end
  const intendedPatientIds = new Set<string>();
  const bookedDoctorIds = new Set<string>(); // track actual doctors who got bookings

  let plan = { ...inputPlan, steps: [...inputPlan.steps] };
  setPlan(plan);

  for (let i = 0; i < plan.steps.length; i++) {
    const step = plan.steps[i];

    // Fix 12: abort if plan was cancelled (phase reset to idle) while executor was awaiting
    if (usePlanStore.getState().phase === 'idle') break;

    if (step.status === 'skipped' || step.status === 'success') continue;

    // ── Expand template steps ────────────────────────────────
    if (step.params._expand) {
      let expanded;
      // Fix 3: for sendNotification, use bookedDoctorIds (captured during execution)
      // so BOTH Dr. Rao and Dr. Mehta get notified, not just the reassigned doctor
      if (step.action === 'sendNotification' && step.params._expand === 'involvedDoctors' && bookedDoctorIds.size > 0) {
        expanded = [...bookedDoctorIds].map(doctorId => {
          const doc = useStore.getState().doctors.find(d => d.id === doctorId);
          return {
            ...step,
            id: `SG-notif-${doctorId}`,
            params: { doctorId, message: step.params.message as string },
            reason: `Notify ${doc?.fullName ?? doctorId} about scheduled follow-ups`,
            status: 'pending' as const,
          };
        });
      } else {
        expanded = expandPlanSteps([step]);
      }
      // Track intended patients from bookAppointment expansion
      expanded.forEach(s => {
        if (s.action === 'bookAppointment' && s.params.patientId)
          intendedPatientIds.add(s.params.patientId as string);
      });
      plan = {
        ...plan,
        steps: [...plan.steps.slice(0, i), ...expanded, ...plan.steps.slice(i + 1)],
      };
      setPlan(plan);
      continue; // re-process index i (now first expanded step)
    }

    // Track booking intentions for non-expanded steps too
    if (step.action === 'bookAppointment' && step.params.patientId) {
      intendedPatientIds.add(step.params.patientId as string);
    }

    // ── Mark running ─────────────────────────────────────────
    updateStep(step.id, { status: 'running' });
    if (typeof step.params.patientId === 'string') setHighlight(step.params.patientId);
    await delay(STEP_DELAY_MS);

    // ── Run action (or simulate in what-if mode) ───────────────────
    const result = whatIf
      ? { ok: true as const, verified: true, verifiedMsg: `[Simulated] ${step.action}` }
      : runAction(step.action, step.params, batchId, 'AI');

    if (!result.ok) {
      const isBlocked   = result.error.startsWith('Blocked:');
      const isSlotError = result.error.includes('no free slots');

      if (isBlocked) {
        updateStep(step.id, { status: 'blocked', error: result.error });
        stepsBlocked++;
        continue;
      }

      if (isSlotError) {
        // Retry once
        updateStep(step.id, { status: 'running', error: undefined });
        await delay(600);
        const retry = whatIf
          ? { ok: true as const, verified: true, verifiedMsg: `[Simulated] ${step.action}` }
          : runAction(step.action, step.params, batchId, 'AI');

        if (retry.ok) {
          updateStep(step.id, { status: 'success', verified: retry.verified, verifiedMsg: retry.verifiedMsg });
          stepsRun++;
          patientsScheduled++;
          // Fix 3: track doctor for notification
          if (step.params.doctorId && typeof step.params.doctorId === 'string') {
            bookedDoctorIds.add(step.params.doctorId);
          }
          setHighlight(null);
          continue;
        }

        // Still failed — ask user
        updateStep(step.id, { status: 'failed', error: retry.error });
        stepsFailed++;

        const remainingBookings = plan.steps.slice(i + 1).filter(
          s => s.action === 'bookAppointment' && s.status === 'pending',
        );
        if (remainingBookings.length === 0) continue;

        const doctorId   = step.params.doctorId as string;
        const doctorName = useStore.getState().doctors.find(d => d.id === doctorId)?.name ?? doctorId;
        const currDoc    = useStore.getState().doctors.find(d => d.id === doctorId);
        const altDoctor  = useStore.getState().doctors.find(
          d => d.id !== doctorId && d.specialty === currDoc?.specialty,
        );
        const altName = altDoctor?.fullName ?? 'an available doctor';
        const altId   = altDoctor?.id ?? '';

        const question = `${doctorName} has no free slots. Move ${remainingBookings.length} remaining patient${remainingBookings.length > 1 ? 's' : ''} to ${altName}?`;
        setPhase('clarifying');
        const yes = await waitForClarification(step.id, question, `Yes, move to ${altName}`, 'No, skip them');
        // phase already restored to 'running' inside waitForClarification callbacks

        if (yes && altId) {
          const patientIds = remainingBookings.map(s => s.params.patientId as string).filter(Boolean);
          const reassignResult = whatIf
            ? { ok: true as const, verified: true, verifiedMsg: '[Simulated] reassignDoctor' }
            : runAction('reassignDoctor', { patientIds, newDoctorId: altId }, batchId, 'AI');

          if (!reassignResult.ok) {
            for (let j = i + 1; j < plan.steps.length; j++) {
              if (plan.steps[j].action === 'bookAppointment' && plan.steps[j].status === 'pending') {
                updateStep(plan.steps[j].id, { status: 'blocked', error: reassignResult.error });
                stepsBlocked++;
              }
            }
            continue;
          }

          // Update remaining steps to new doctor
          plan = {
            ...plan,
            steps: plan.steps.map(s =>
              s.action === 'bookAppointment' &&
              s.status === 'pending' &&
              patientIds.includes(s.params.patientId as string)
                ? { ...s, params: { ...s.params, doctorId: altId }, reason: `Book follow-up with ${altName} (reassigned)` }
                : s,
            ),
          };
          setPlan(plan);
        } else {
          for (let j = i + 1; j < plan.steps.length; j++) {
            if (plan.steps[j].action === 'bookAppointment' && plan.steps[j].status === 'pending') {
              updateStep(plan.steps[j].id, { status: 'skipped' });
            }
          }
        }
        continue;
      }

      // Generic failure
      updateStep(step.id, { status: 'failed', error: result.error });
      stepsFailed++;
      continue;
    }

    // ── SUCCESS ──────────────────────────────────────────────
    updateStep(step.id, {
      status: 'success',
      verified: result.verified,
      verifiedMsg: result.ok ? result.verifiedMsg : '',
      output: result.output,
    });
    stepsRun++;
    if (step.action === 'bookAppointment') {
      patientsScheduled++;
      // Fix 3: track which doctors actually received bookings
      if (step.params.doctorId && typeof step.params.doctorId === 'string') {
        bookedDoctorIds.add(step.params.doctorId);
      }
    }
    setHighlight(null);
  }

  setHighlight(null);

  // ── Final verification: count actual scheduled patients ───
  // This catches any discrepancy between our counter and reality
  if (intendedPatientIds.size > 0) {
    const actualScheduled = useStore.getState().patients.filter(
      p => intendedPatientIds.has(p.id) && p.followUpStatus === 'scheduled',
    ).length;
    // Trust the actual state over our counter
    patientsScheduled = actualScheduled;
  }

  const notifSteps = plan.steps.filter(s => s.action === 'sendNotification');
  const uniqueDoctors = new Set(notifSteps.map(s => s.params.doctorId as string)).size;
  const manualClicks = 6 + patientsScheduled * 3 + 2 * uniqueDoctors;

  setSummary({
    stepsRun, stepsBlocked, stepsFailed, patientsScheduled,
    elapsedSec: Math.round((Date.now() - startMs) / 1000),
    batchId, manualClicks,
    whatIf,
  });

  // Idea 18: accumulate saved clicks
  if (!whatIf) useStore.getState()._addSavedClicks(manualClicks);

  setPhase('done');
}
