/**
 * Idea 15 — Patient timeline drawer
 * Click any patient row → slide-in drawer showing full history.
 */
import { X, Calendar, Bell, UserRoundPen, Activity } from 'lucide-react';
import { useStore } from '../store/useStore';
import type { Patient } from '../data/seed';

type Props = { patient: Patient; onClose: () => void };

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function PatientTimeline({ patient, onClose }: Props) {
  const { appointments, notifications, doctors, auditLog } = useStore();

  const doctor = doctors.find(d => d.id === patient.doctorId);
  const patAppts = appointments
    .filter(a => a.patientId === patient.id)
    .sort((a, b) => b.bookedAt.localeCompare(a.bookedAt));
  const patNotifs = notifications
    .filter(n => n.patientId === patient.id)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const patAudit = auditLog
    .filter(e => JSON.stringify(e.params).includes(patient.id))
    .slice(0, 10);

  // Risk level based on HbA1c
  const risk = patient.hba1c == null ? null
    : patient.hba1c >= 10 ? { label: 'High Risk', color: 'text-red-600 bg-red-50 border-red-200' }
    : patient.hba1c >= 8  ? { label: 'Medium Risk', color: 'text-amber-600 bg-amber-50 border-amber-200' }
    : { label: 'Controlled', color: 'text-emerald-600 bg-emerald-50 border-emerald-200' };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="w-full max-w-sm bg-white shadow-2xl flex flex-col border-l border-slate-200 animate-[slideInRight_0.25s_ease]">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-800">{patient.name}</h2>
            <p className="text-xs text-slate-400 mt-0.5">{patient.mrn} · {patient.ward}</p>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-medium">{patient.condition}</span>
              {risk && <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${risk.color}`}>{risk.label}{patient.hba1c ? ` · HbA1c ${patient.hba1c}%` : ''}</span>}
              <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${patient.followUpStatus === 'scheduled' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                {patient.followUpStatus === 'scheduled' ? '✓ Follow-up Scheduled' : 'Follow-up Pending'}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">

          {/* Basic info */}
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Age / Gender</p>
              <p className="font-semibold mt-1">{patient.age} · {patient.gender === 'M' ? 'Male' : 'Female'}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3">
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Discharge Date</p>
              <p className="font-semibold mt-1">{formatDate(patient.dischargeDate)}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 col-span-2">
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Diagnosis</p>
              <p className="font-semibold mt-1 text-sm">{patient.diagnosis}</p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 col-span-2">
              <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">Assigned Doctor</p>
              <p className="font-semibold mt-1">{doctor?.fullName ?? patient.doctorId}</p>
              <p className="text-xs text-slate-400">{doctor?.specialty}</p>
            </div>
          </div>

          {/* Appointments */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />Appointments ({patAppts.length})
            </h3>
            {patAppts.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No appointments booked yet</p>
            ) : (
              <div className="flex flex-col gap-2">
                {patAppts.map(a => {
                  const doc = doctors.find(d => d.id === a.doctorId);
                  return (
                    <div key={a.id} className="rounded-lg border border-slate-100 p-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{a.date} · {a.time}</span>
                        <span className={`px-1.5 py-0.5 rounded-full border text-xs font-medium ${
                          a.status === 'scheduled' ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : a.status === 'cancelled' ? 'bg-slate-100 text-slate-500 border-slate-200'
                          : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>{a.status}</span>
                      </div>
                      <p className="text-slate-400 mt-0.5">{doc?.name} · {a.source}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notifications */}
          <div>
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5" />Notifications ({patNotifs.length})
            </h3>
            {patNotifs.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No notifications sent</p>
            ) : (
              <div className="flex flex-col gap-2">
                {patNotifs.slice(0, 5).map(n => (
                  <div key={n.id} className="rounded-lg border border-slate-100 p-2.5 text-xs">
                    <p className="text-slate-600">{n.message}</p>
                    <p className="text-slate-400 mt-0.5">{formatDateTime(n.sentAt)} · {n.channel}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit trail */}
          {patAudit.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />Action History
              </h3>
              <div className="flex flex-col gap-1.5">
                {patAudit.map(e => (
                  <div key={e.id} className="flex items-center gap-2 text-xs">
                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                      e.result === 'success' ? 'bg-emerald-400' : e.result === 'blocked' ? 'bg-amber-400' : 'bg-red-400'
                    }`} />
                    <span className="text-slate-600 font-medium">{e.action}</span>
                    <span className="text-slate-400 ml-auto">{new Date(e.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
