import { useState } from 'react';
import { CalendarPlus, UserRoundPen, Bell, X } from 'lucide-react';
import { useStore } from '../store/useStore';
import { runAction } from '../actions/runAction';
import { checkPermission } from '../permissions/engine';
import { toast } from './Toast';

let _batchCounter = 3000;
function newBatch() { return `BATCH-B${String(++_batchCounter)}`; }

// ── Reassign Modal ────────────────────────────────────────────────────────────
function ReassignModal({ patientIds, onClose }: { patientIds: string[]; onClose: () => void }) {
  const { doctors, currentRole } = useStore();
  const [newDoctorId, setNewDoctorId] = useState(doctors[0]?.id ?? '');
  const [loading, setLoading] = useState(false);
  const canReassign = checkPermission('reassignDoctor', currentRole).allowed;

  async function handleConfirm() {
    setLoading(true);
    const batchId = newBatch();
    const result = runAction('reassignDoctor', { patientIds, newDoctorId }, batchId, 'Manual');
    setLoading(false);
    if (result.ok) {
      toast.show(`✓ ${patientIds.length} patient${patientIds.length > 1 ? 's' : ''} reassigned`, 'success', batchId);
      onClose();
    } else {
      toast.show(result.error, 'error');
      onClose();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-slate-200 p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-800">Reassign Doctor</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
        </div>
        <p className="text-sm text-slate-500">{patientIds.length} patient{patientIds.length > 1 ? 's' : ''} will be reassigned.</p>
        {!canReassign && (
          <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            Requires Doctor role.
          </div>
        )}
        <select
          value={newDoctorId}
          onChange={e => setNewDoctorId(e.target.value)}
          disabled={!canReassign}
          className="text-sm border border-slate-200 rounded-xl px-3 py-2.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          {doctors.map(d => <option key={d.id} value={d.id}>{d.fullName} — {d.specialty}</option>)}
        </select>
        <div className="flex gap-3">
          <button
            onClick={handleConfirm}
            disabled={!canReassign || loading}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-40 transition-colors"
          >
            {loading ? 'Reassigning…' : 'Confirm'}
          </button>
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors">Cancel</button>
        </div>
      </div>
    </div>
  );
}

// ── Failure clarification card (slot exhaustion during bulk booking) ───────────
type FailCard = {
  question: string;
  altDoctorId: string;
  altName: string;
  remaining: string[];
  batchId: string;
  onDone: () => void;
};

function SlotFailCard({ card }: { card: FailCard }) {
  const [done, setDone] = useState(false);

  function handleYes() {
    setDone(true);
    runAction('reassignDoctor', { patientIds: card.remaining, newDoctorId: card.altDoctorId }, card.batchId, 'Manual');
    for (const pid of card.remaining) {
      runAction('bookAppointment', { patientId: pid, doctorId: card.altDoctorId, source: 'Manual' }, card.batchId, 'Manual');
    }
    toast.show(`✓ Remaining patients moved & booked with ${card.altName}`, 'success', card.batchId);
    card.onDone();
  }

  function handleNo() {
    setDone(true);
    toast.show(`Skipped ${card.remaining.length} remaining patients`, 'info');
    card.onDone();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm border border-blue-300 p-5 flex flex-col gap-4">
        <p className="text-sm font-semibold text-blue-800">{card.question}</p>
        <div className="flex gap-3">
          <button
            onClick={handleYes}
            disabled={done}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-40 transition-colors"
          >
            {done ? '✓ Done' : `Yes, move to ${card.altName}`}
          </button>
          <button onClick={handleNo} className="flex-1 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors">
            No, skip them
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main BulkActionBar ────────────────────────────────────────────────────────
export default function BulkActionBar() {
  const { selectedPatientIds, patients, doctors, slots, clearSelection, currentRole } = useStore();
  const selectedIds = Array.from(selectedPatientIds);
  const count       = selectedIds.length;

  const [loading, setLoading]         = useState(false);
  const [showReassign, setShowReassign] = useState(false);
  const [failCard, setFailCard]        = useState<FailCard | null>(null);

  if (count === 0) return null;

  const canBook     = checkPermission('bookAppointment', currentRole).allowed;
  const canReassign = checkPermission('reassignDoctor',  currentRole).allowed;
  const canNotify   = checkPermission('sendNotification',currentRole).allowed;

  async function handleBulkBook() {
    if (!canBook) { toast.show('Requires Doctor or Nurse role', 'warning'); return; }
    setLoading(true);
    const batchId = newBatch();
    let booked = 0, failed: string[] = [];
    let failedDoctorId = '';

    for (const pid of selectedIds) {
      const patient = patients.find(p => p.id === pid);
      if (!patient) continue;
      const doctorId = patient.doctorId;
      const result = runAction('bookAppointment', { patientId: pid, doctorId, source: 'Manual' }, batchId, 'Manual');
      if (result.ok) {
        booked++;
      } else if (result.error.includes('no free slots')) {
        failed.push(pid);
        failedDoctorId = doctorId;
      }
    }

    setLoading(false);

    if (failed.length > 0) {
      // Find alternate doctor
      const failedDoc = doctors.find(d => d.id === failedDoctorId);
      const altDoctor = doctors.find(d => d.id !== failedDoctorId && d.specialty === failedDoc?.specialty);
      if (altDoctor) {
        setFailCard({
          question: `${failedDoc?.name} has no free slots. Move ${failed.length} remaining patient${failed.length > 1 ? 's' : ''} to ${altDoctor.fullName}?`,
          altDoctorId: altDoctor.id,
          altName: altDoctor.name,
          remaining: failed,
          batchId,
          onDone: () => {
            setFailCard(null);
            clearSelection();
            toast.show(`✓ ${booked} booked`, 'success', batchId);
          },
        });
        return;
      }
    }

    if (booked > 0) toast.show(`✓ ${booked} appointment${booked > 1 ? 's' : ''} booked`, 'success', batchId);
    clearSelection();
  }

  async function handleBulkNotify() {
    if (!canNotify) { toast.show('Requires Doctor or Nurse role', 'warning'); return; }
    const batchId = newBatch();
    const doctorIds = [...new Set(selectedIds.map(id => patients.find(p => p.id === id)?.doctorId).filter((d): d is string => !!d))];
    const patientCount = selectedIds.length;

    for (const doctorId of doctorIds) {
      // Fix 9: count patients per this specific doctor, not total selectedIds
      const docPatientIds = selectedIds.filter(id => patients.find(p => p.id === id)?.doctorId === doctorId);
      const docCount = docPatientIds.length;
      runAction('sendNotification', {
        doctorId,
        message: `${docCount} of your patient${docCount > 1 ? 's have' : ' has'} been selected for follow-up scheduling.`,
        source: 'Manual',
        batchId,
      }, batchId, 'Manual');
    }

    toast.show(`✓ Notified ${doctorIds.length} doctor${doctorIds.length > 1 ? 's' : ''} about ${patientCount} patients`, 'success', batchId);
    clearSelection();
  }

  return (
    <>
      {/* Sticky bottom bar */}
      <div className="sticky bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-lg px-4 py-3 flex items-center gap-3 z-20 rounded-b-2xl">
        <span className="text-sm font-semibold text-slate-700 flex-shrink-0">
          {count} selected
        </span>

        <div className="flex gap-2 flex-1 flex-wrap">
          {/* Book follow-ups */}
          <button
            onClick={handleBulkBook}
            disabled={loading || !canBook}
            title={!canBook ? 'Requires Doctor or Nurse role' : undefined}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarPlus className="w-3.5 h-3.5" />}
            Book follow-ups ({count})
          </button>

          {/* Reassign */}
          <button
            onClick={() => setShowReassign(true)}
            disabled={!canReassign}
            title={!canReassign ? 'Requires Doctor role' : undefined}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <UserRoundPen className="w-3.5 h-3.5" />
            Reassign ({count})
          </button>

          {/* Notify */}
          <button
            onClick={handleBulkNotify}
            disabled={!canNotify}
            title={!canNotify ? 'Requires Doctor or Nurse role' : undefined}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <Bell className="w-3.5 h-3.5" />
            Notify doctors ({count})
          </button>
        </div>

        {/* Clear */}
        <button onClick={clearSelection} className="flex items-center gap-1 text-sm text-slate-400 hover:text-slate-600 flex-shrink-0">
          <X className="w-3.5 h-3.5" />Clear
        </button>
      </div>

      {showReassign && (
        <ReassignModal patientIds={selectedIds} onClose={() => setShowReassign(false)} />
      )}
      {failCard && <SlotFailCard card={failCard} />}
    </>
  );
}
