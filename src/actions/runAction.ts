import { useStore } from '../store/useStore';
import type { AuditEntry, ChangeRecord } from '../store/useStore';
import { checkPermission } from '../permissions/engine';
import { REGISTRY } from './registry';
import type { ActionParams } from './registry';

let _entryCounter = 0;

export type RunResult =
  | { ok: true;  verified: boolean; verifiedMsg: string; output?: unknown }
  | { ok: false; error: string;    verified: false; verifiedMsg: string };

function buildVerifiedMsg(actionName: string, params: ActionParams, changes: ChangeRecord[]): string {
  const store = useStore.getState();
  switch (actionName) {
    case 'filterPatients': {
      const count = store.getFilteredPatients().length;
      const parts: string[] = [];
      if (params.condition) parts.push(String(params.condition));
      if (params.dischargeWithinDays != null) parts.push(`last ${String(params.dischargeWithinDays)}d`);
      const label = parts.length ? ` (${parts.join(', ')})` : '';
      return `${count} patient${count !== 1 ? 's' : ''} match${count === 1 ? 'es' : ''}${label}`;
    }
    case 'selectPatients': {
      const n = store.selectedPatientIds.size;
      return `${n} patient${n !== 1 ? 's' : ''} selected`;
    }
    case 'bookAppointment': {
      const pid = params.patientId as string;
      const p   = store.patients.find(x => x.id === pid);
      const doc = store.doctors.find(d => d.id === (params.doctorId as string));
      const appt = [...store.appointments].reverse().find(a => a.patientId === pid && a.status === 'scheduled');
      const slot = appt ? `${appt.date} ${appt.time}` : '';
      return `Booked ${p?.name ?? pid} with ${doc?.name ?? params.doctorId}${slot ? ` · ${slot}` : ''}`;
    }
    case 'reassignDoctor': {
      const ids = params.patientIds as string[];
      const doc = store.doctors.find(d => d.id === (params.newDoctorId as string));
      return `${ids.length} patient${ids.length !== 1 ? 's' : ''} reassigned to ${doc?.name ?? params.newDoctorId}`;
    }
    case 'sendNotification': {
      const doc = store.doctors.find(d => d.id === (params.doctorId as string));
      return `Notification sent to ${doc?.name ?? (params.doctorId as string) ?? 'recipient'} via Portal`;
    }
    case 'openPage':
      return `Navigated to ${String(params.page)}`;
    case 'checkAvailability': {
      const free = store.slots.filter(s => s.doctorId === (params.doctorId as string) && !s.booked).length;
      const doc  = store.doctors.find(d => d.id === (params.doctorId as string));
      return `${doc?.name ?? params.doctorId}: ${free} free slot${free !== 1 ? 's' : ''}`;
    }
    case 'cancelAppointment': {
      return `Appointment cancelled — slot freed`;
    }
    default:
      return `${actionName} completed`;
  }
}

export function runAction(
  actionName: string,
  params: ActionParams,
  batchId: string,
  source: 'Manual' | 'AI' = 'AI',
): RunResult {
  const store = useStore.getState();
  const role  = store.currentRole;
  const timestamp = new Date().toISOString();
  const id = `AUD-${String(++_entryCounter).padStart(6, '0')}`;

  // ── 1. Permission check ──────────────────────────────────────
  const perm = checkPermission(actionName, role);
  if (!perm.allowed) {
    const entry: AuditEntry = {
      id, timestamp, user: role, role,
      action: actionName, params,
      result: 'blocked', reason: perm.reason,
      batchId, source, changes: [],
    };
    store._addAuditEntry(entry);
    return { ok: false, error: perm.reason, verified: false, verifiedMsg: '' };
  }

  // ── 2. Look up action ────────────────────────────────────────
  const action = REGISTRY[actionName];
  if (!action) {
    const reason = `Unknown action: "${actionName}"`;
    const entry: AuditEntry = {
      id, timestamp, user: role, role,
      action: actionName, params,
      result: 'failed', reason, batchId, source, changes: [],
    };
    store._addAuditEntry(entry);
    return { ok: false, error: reason, verified: false, verifiedMsg: '' };
  }

  // ── 3. Validate params ───────────────────────────────────────
  const validationError = action.validate(params);
  if (validationError) {
    const reason = `Validation failed: ${validationError}`;
    const entry: AuditEntry = {
      id, timestamp, user: role, role,
      action: actionName, params,
      result: 'failed', reason, batchId, source, changes: [],
    };
    store._addAuditEntry(entry);
    return { ok: false, error: reason, verified: false, verifiedMsg: '' };
  }

  // ── 4. Execute ───────────────────────────────────────────────
  const execResult = action.execute(params);
  const changes: ChangeRecord[] = execResult.changes;

  if (!execResult.ok) {
    const reason = execResult.error;
    const entry: AuditEntry = {
      id, timestamp, user: role, role,
      action: actionName, params,
      result: 'failed', reason, batchId, source, changes,
    };
    store._addAuditEntry(entry);
    return { ok: false, error: reason, verified: false, verifiedMsg: '' };
  }

  // ── 5. Verify ────────────────────────────────────────────────
  const verified = action.verify(params, changes);
  const verifiedMsg = buildVerifiedMsg(actionName, params, changes);
  const reason = verified
    ? `${actionName} executed and verified successfully`
    : `${actionName} executed but verification failed`;

  // ── 6. Audit log ─────────────────────────────────────────────
  const entry: AuditEntry = {
    id, timestamp, user: role, role,
    action: actionName, params,
    result: 'success', reason,
    batchId, source, changes,
  };
  store._addAuditEntry(entry);

  return {
    ok: true, verified, verifiedMsg,
    output: 'output' in execResult ? execResult.output : undefined,
  };
}
