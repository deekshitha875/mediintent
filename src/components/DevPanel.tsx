import { useState } from 'react';
import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import { useStore } from '../store/useStore';
import { runAction } from '../actions/runAction';

type LastResult = {
  action: string;
  result: ReturnType<typeof runAction>;
};

let _batchCounter = 1;
function newBatch() { return `BATCH-${String(_batchCounter++).padStart(4, '0')}`; }

export default function DevPanel() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<LastResult | null>(null);
  const [currentBatch, setCurrentBatch] = useState(newBatch);

  const { selectedPatientIds, auditLog } = useStore();
  const selectedIds = Array.from(selectedPatientIds);

  function run(actionName: string, params: Record<string, unknown>) {
    const result = runAction(actionName, params, currentBatch);
    setLast({ action: actionName, result });
  }

  function freshBatch() { setCurrentBatch(newBatch()); }

  const lastBatchId = auditLog.find((e) => e.result === 'success')?.batchId ?? null;

  return (
    <div className="fixed bottom-4 left-4 z-50 w-80 font-mono text-xs">
      <div className="bg-slate-900 rounded-2xl shadow-2xl border border-slate-700 overflow-hidden">
        {/* Header */}
        <button
          onClick={() => setOpen((o) => !o)}
          className="w-full flex items-center justify-between px-4 py-2.5 text-slate-300 hover:text-white transition-colors"
        >
          <div className="flex items-center gap-2">
            <Terminal className="w-3.5 h-3.5" />
            <span className="font-semibold">Dev Panel</span>
            <span className="text-slate-500">({currentBatch})</span>
          </div>
          {open ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
        </button>

        {open && (
          <div className="border-t border-slate-700 px-4 py-3 flex flex-col gap-2">
            {/* Action buttons */}
            <div className="flex flex-col gap-1.5">
              <Btn
                label="① Filter Diabetic last 7d"
                onClick={() => run('filterPatients', { condition: 'Diabetes', dischargeWithinDays: 7 })}
              />
              <Btn
                label="② Select all filtered"
                onClick={() => run('selectPatients', { mode: 'allFiltered' })}
              />
              <Btn
                label={`③ Book appt for selected → Dr. Rao${selectedIds.length ? ` (${selectedIds.length} pts)` : ''}`}
                onClick={() => {
                  for (const pid of selectedIds) {
                    run('bookAppointment', { patientId: pid, doctorId: 'd1' });
                  }
                }}
              />
              <Btn
                label={`④ Reassign selected → Dr. Mehta${selectedIds.length ? ` (${selectedIds.length} pts)` : ''}`}
                onClick={() =>
                  run('reassignDoctor', { patientIds: selectedIds, newDoctorId: 'd2' })
                }
              />
              <Btn
                label="⑤ Notify Dr. Rao"
                onClick={() =>
                  run('sendNotification', {
                    doctorId: 'd1',
                    message: 'Please review follow-up schedule for diabetic patients.',
                  })
                }
              />
              <Btn
                label={`⑥ Undo last batch${lastBatchId ? ` (${lastBatchId})` : ''}`}
                onClick={() => {
                  if (lastBatchId) run('undoBatch', { batchId: lastBatchId });
                  else setLast({ action: 'undoBatch', result: { ok: false, error: 'No batch found', verified: false } });
                }}
                variant="danger"
              />
            </div>

            <button
              onClick={freshBatch}
              className="text-slate-500 hover:text-slate-300 text-xs text-left transition-colors"
            >
              ⟳ New batch ID
            </button>

            {/* Last result */}
            {last && (
              <div className="mt-1">
                <div className="text-slate-500 mb-1">Last: {last.action}</div>
                <pre className={`rounded-lg p-2 text-xs overflow-x-auto leading-relaxed ${
                  last.result.ok
                    ? 'bg-emerald-950 text-emerald-300'
                    : 'bg-red-950 text-red-300'
                }`}>
                  {JSON.stringify(last.result, null, 2)}
                </pre>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Btn({
  label, onClick, variant = 'default',
}: { label: string; onClick: () => void; variant?: 'default' | 'danger' }) {
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-3 py-1.5 rounded-lg transition-colors text-xs font-medium ${
        variant === 'danger'
          ? 'bg-red-900/40 text-red-300 hover:bg-red-900/70 border border-red-800'
          : 'bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-600'
      }`}
    >
      {label}
    </button>
  );
}
