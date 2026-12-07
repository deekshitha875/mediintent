import { useState } from 'react';
import { CalendarCheck, XCircle, CalendarPlus } from 'lucide-react';
import { useStore } from '../store/useStore';
import { runAction } from '../actions/runAction';
import { checkPermission } from '../permissions/engine';
import { toast } from '../components/Toast';
import BookingModal from '../components/BookingModal';
import type { Patient } from '../data/seed';

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}
function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

const statusBadge = (status: string) => {
  if (status === 'scheduled') return 'bg-blue-50 text-blue-700 border border-blue-200';
  if (status === 'completed') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  return 'bg-slate-100 text-slate-500 border border-slate-200';
};
const sourceBadge = (source: string) =>
  source === 'Manual'
    ? 'bg-purple-50 text-purple-700 border border-purple-200'
    : 'bg-sky-50 text-sky-700 border border-sky-200';

let _cancelBatch = 9000;
function newBatch() { return `BATCH-C${String(++_cancelBatch)}`; }

export default function AppointmentsPage() {
  const { appointments, patients, doctors, currentRole } = useStore();
  const [filterDoctor, setFilterDoctor] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [bookingPatient, setBookingPatient] = useState<Patient | null>(null);
  const [patientSearch, setPatientSearch] = useState('');

  const canCancel = checkPermission('cancelAppointment', currentRole).allowed;
  const canBook   = checkPermission('bookAppointment', currentRole).allowed;

  const filtered = appointments.filter(a => {
    if (filterDoctor && a.doctorId !== filterDoctor) return false;
    if (filterStatus && a.status !== filterStatus) return false;
    return true;
  }).slice().sort((a, b) => b.bookedAt.localeCompare(a.bookedAt));

  function handleCancel(appointmentId: string) {
    const batchId = newBatch();
    const result = runAction('cancelAppointment', { appointmentId }, batchId, 'Manual');
    if (result.ok) {
      toast.show('Appointment cancelled — slot freed', 'info', batchId);
    } else {
      toast.show(result.error, 'error');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Appointments</h1>
          <p className="text-sm text-slate-500 mt-0.5">{appointments.length} total · {filtered.length} shown</p>
        </div>
        <button
          onClick={() => canBook && setPatientSearch('')}
          disabled={!canBook}
          title={!canBook ? 'Requires Doctor or Nurse role' : 'Book a new appointment'}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <CalendarPlus className="w-4 h-4" />Book Appointment
        </button>
      </div>

      {/* Patient search for booking */}
      {canBook && patientSearch !== null && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex flex-col gap-3">
          <p className="text-sm font-semibold text-slate-700">Select a patient to book:</p>
          <input
            type="text"
            placeholder="Search patient by name or MRN…"
            value={patientSearch}
            onChange={e => setPatientSearch(e.target.value)}
            className="text-sm border border-slate-200 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoFocus
          />
          <div className="max-h-48 overflow-y-auto flex flex-col gap-1">
            {patients
              .filter(p => p.name.toLowerCase().includes(patientSearch.toLowerCase()) || p.mrn.toLowerCase().includes(patientSearch.toLowerCase()))
              .slice(0, 8)
              .map(p => (
                <button key={p.id}
                  onClick={() => { setBookingPatient(p); setPatientSearch(''); }}
                  className="text-left px-3 py-2 rounded-lg hover:bg-blue-50 text-sm transition-colors flex items-center justify-between"
                >
                  <span><span className="font-medium">{p.name}</span> <span className="text-slate-400 text-xs">{p.mrn}</span></span>
                  <span className={`text-xs px-2 py-0.5 rounded-full border ${p.followUpStatus === 'scheduled' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-500 border-slate-200'}`}>
                    {p.followUpStatus === 'scheduled' ? 'Scheduled' : 'None'}
                  </span>
                </button>
              ))}
          </div>
          <button onClick={() => setPatientSearch('')} className="text-xs text-slate-400 hover:text-slate-600 self-start">Cancel</button>
        </div>
      )}

      {/* Filters */}
      {appointments.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 flex gap-3 flex-wrap">
          <select
            value={filterDoctor}
            onChange={e => setFilterDoctor(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Doctors</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.fullName}</option>)}
          </select>
          <select
            value={filterStatus}
            onChange={e => setFilterStatus(e.target.value)}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">All Statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
              <CalendarCheck className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium">No appointments yet</p>
            <p className="text-sm text-slate-400">Booked appointments will appear here</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">ID</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Patient</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Doctor</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Time</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Status</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Source</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">Booked At</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(a => {
                  const patient = patients.find(p => p.id === a.patientId);
                  const doctor  = doctors.find(d => d.id === a.doctorId);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs text-slate-400">{a.id}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{patient?.name ?? a.patientId}</div>
                        <div className="text-xs text-slate-400">{patient?.mrn}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{doctor?.name ?? a.doctorId}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatDate(a.date)}</td>
                      <td className="px-4 py-3 text-slate-600">{a.time}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusBadge(a.status)}`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${sourceBadge(a.source)}`}>
                          {a.source}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">{formatDateTime(a.bookedAt)}</td>
                      <td className="px-4 py-3">
                        {a.status === 'scheduled' && (
                          <button
                            onClick={() => handleCancel(a.id)}
                            disabled={!canCancel}
                            title={!canCancel ? 'Requires Doctor or Nurse role' : 'Cancel appointment'}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-red-600 border border-red-200 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                          >
                            <XCircle className="w-3 h-3" />Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {bookingPatient && (
        <BookingModal patient={bookingPatient} onClose={() => setBookingPatient(null)} />
      )}
    </div>
  );
}
