import { useState, useEffect } from 'react';
import { X, Calendar, Clock, AlertCircle } from 'lucide-react';
import { useStore } from '../store/useStore';
import { runAction } from '../actions/runAction';
import { checkPermission } from '../permissions/engine';
import { toast } from './Toast';
import type { Patient } from '../data/seed';

type Props = {
  patient: Patient;
  onClose: () => void;
};

let _batchCounter = 2000;
function newBatch() { return `BATCH-M${String(++_batchCounter)}`; }

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
}

export default function BookingModal({ patient, onClose }: Props) {
  const { doctors, slots, currentRole } = useStore();

  const canBook = checkPermission('bookAppointment', currentRole).allowed;

  // Doctor selection — default to patient's current doctor
  const [selectedDoctorId, setSelectedDoctorId] = useState(patient.doctorId);
  const [selectedSlotId, setSelectedSlotId]     = useState('');
  const [error, setError]  = useState('');
  const [loading, setLoading] = useState(false);

  // Available doctors (same specialty as current, or all)
  const currentDoc    = doctors.find(d => d.id === patient.doctorId);
  const samSpec       = doctors.filter(d => d.specialty === currentDoc?.specialty);
  const doctorOptions = samSpec.length > 1 ? samSpec : doctors;

  // Free slots for selected doctor
  const freeSlots = slots.filter(s => s.doctorId === selectedDoctorId && !s.booked);

  // Reset slot when doctor changes
  useEffect(() => { setSelectedSlotId(''); setError(''); }, [selectedDoctorId]);

  async function handleConfirm() {
    if (!selectedSlotId) { setError('Please select a time slot.'); return; }
    setLoading(true);
    setError('');

    const batchId = newBatch();
    const result = runAction(
      'bookAppointment',
      { patientId: patient.id, doctorId: selectedDoctorId, slotId: selectedSlotId, source: 'Manual' },
      batchId,
      'Manual',
    );

    setLoading(false);
    if (result.ok) {
      toast.show(
        `✓ Follow-up booked for ${patient.name}`,
        'success',
        batchId,
      );
      onClose();
    } else {
      setError(result.error);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-800">
              {patient.followUpStatus === 'scheduled' ? 'Reschedule' : 'Book'} Follow-up
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">{patient.name} · {patient.mrn}</p>
            <span className="inline-block mt-1.5 text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
              {patient.condition}
            </span>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition-colors p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          {!canBook && (
            <div className="flex items-center gap-2 text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              Booking requires Doctor or Nurse role.
            </div>
          )}

          {/* Doctor selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Doctor
            </label>
            <select
              value={selectedDoctorId}
              onChange={e => setSelectedDoctorId(e.target.value)}
              disabled={!canBook}
              className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {doctorOptions.map(d => (
                <option key={d.id} value={d.id}>{d.fullName} — {d.specialty}</option>
              ))}
            </select>
          </div>

          {/* Slot picker */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">
              Available Slots
            </label>
            {freeSlots.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                No free slots for this doctor. Choose a different doctor above.
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {freeSlots.map(slot => (
                  <button
                    key={slot.id}
                    onClick={() => setSelectedSlotId(slot.id)}
                    disabled={!canBook}
                    className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all text-left ${
                      selectedSlotId === slot.id
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/50'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                    <span>
                      <span className="block text-xs text-slate-400">{formatDate(slot.date)}</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{slot.time}</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-5 pb-5">
          <button
            onClick={handleConfirm}
            disabled={!canBook || loading || !selectedSlotId || freeSlots.length === 0}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {loading ? 'Booking…' : 'Confirm'}
          </button>
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
