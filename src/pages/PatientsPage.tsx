import { useState } from 'react';
import { Search, Filter, Users, CheckSquare, Square, Minus, CalendarPlus, FileUp } from 'lucide-react';
import { useStore } from '../store/useStore';
import { usePlanStore } from '../store/usePlanStore';
import { checkPermission } from '../permissions/engine';
import BookingModal from '../components/BookingModal';
import BulkActionBar from '../components/BulkActionBar';
import PatientTimeline from '../components/PatientTimeline';
import CsvUpload from '../components/CsvUpload';
import type { Patient } from '../data/seed';

const CONDITIONS = [
  'Diabetes', 'Hypertension', 'Heart Failure', 'Fracture',
  'Knee Replacement', 'Asthma', 'COPD', 'Pneumonia', 'Typhoid', 'Dengue',
];
const DISCHARGE_WINDOWS = [
  { label: 'All time',     value: null },
  { label: 'Last 7 days',  value: 7 },
  { label: 'Last 14 days', value: 14 },
  { label: 'Last 30 days', value: 30 },
];

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function PatientsPage() {
  const {
    doctors, filters, setFilters, clearFilters,
    selectedPatientIds, toggleSelectPatient, selectAllFiltered, clearSelection,
    getFilteredPatients, currentRole,
  } = useStore();
  const { highlightedPatientId } = usePlanStore();
  const [bookingPatient, setBookingPatient] = useState<Patient | null>(null);
  const [timelinePatient, setTimelinePatient] = useState<Patient | null>(null);
  const [showCsv, setShowCsv] = useState(false);

  const filtered     = getFilteredPatients();
  const total        = filtered.length;
  const selectedCount = selectedPatientIds.size;

  const allSelected  = total > 0 && filtered.every(p => selectedPatientIds.has(p.id));
  const someSelected = !allSelected && filtered.some(p => selectedPatientIds.has(p.id));

  const hasFilters = filters.condition || filters.dischargeWithinDays !== null || filters.doctorId || filters.search;
  const canBook    = checkPermission('bookAppointment', currentRole).allowed;

  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Patients</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {total} patient{total !== 1 ? 's' : ''}
            {selectedCount > 0 && (
              <span className="ml-2 font-semibold text-blue-600">· {selectedCount} selected</span>
            )}
          </p>
        </div>
        {selectedCount > 0 && (
          <button onClick={clearSelection} className="text-sm text-slate-500 hover:text-slate-700 underline underline-offset-2">
            Clear selection
          </button>
        )}
        <button
          onClick={() => setShowCsv(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-sm font-medium transition-colors ml-auto"
          title="Upload CSV to select patients"
        >
          <FileUp className="w-3.5 h-3.5" />Upload CSV
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-sm font-medium text-slate-500">
            <Filter className="w-4 h-4" />Filters
          </div>
          <select
            value={filters.condition}
            onChange={e => setFilters({ condition: e.target.value })}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">All Conditions</option>
            {CONDITIONS.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <select
            value={filters.dischargeWithinDays ?? ''}
            onChange={e => setFilters({ dischargeWithinDays: e.target.value === '' ? null : Number(e.target.value) })}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            {DISCHARGE_WINDOWS.map(w => <option key={w.label} value={w.value ?? ''}>{w.label}</option>)}
          </select>
          <select
            value={filters.doctorId}
            onChange={e => setFilters({ doctorId: e.target.value })}
            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
          >
            <option value="">All Doctors</option>
            {doctors.map(d => <option key={d.id} value={d.id}>{d.fullName}</option>)}
          </select>
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search name, MRN, diagnosis, ward…"
              value={filters.search}
              onChange={e => setFilters({ search: e.target.value })}
              className="w-full text-sm border border-slate-200 rounded-lg pl-9 pr-3 py-1.5 bg-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          {hasFilters && (
            <button onClick={clearFilters} className="text-sm text-blue-600 hover:text-blue-700 font-medium">Clear filters</button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {total === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
              <Users className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium">No patients match your filters</p>
            {hasFilters && (
              <button onClick={clearFilters} className="text-sm text-blue-600 hover:text-blue-700 font-medium underline underline-offset-2">Clear all filters</button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="w-10 px-4 py-3">
                    <button
                      onClick={selectAllFiltered}
                      className="flex items-center justify-center text-slate-400 hover:text-blue-600 transition-colors"
                    >
                      {allSelected ? <CheckSquare className="w-4 h-4 text-blue-600" />
                        : someSelected ? <Minus className="w-4 h-4 text-blue-500" />
                        : <Square className="w-4 h-4" />}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">Name</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Age</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Condition</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Diagnosis</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Ward</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">Discharge Date</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Doctor</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">Follow-up</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(p => {
                  const isSelected   = selectedPatientIds.has(p.id);
                  const isHighlighted = highlightedPatientId === p.id;
                  const doctor        = doctors.find(d => d.id === p.doctorId);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => toggleSelectPatient(p.id)}
                      className={`cursor-pointer transition-colors ${
                        isHighlighted ? 'bg-blue-100 ring-2 ring-inset ring-blue-400'
                          : isSelected   ? 'bg-blue-50 hover:bg-blue-100'
                          : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center">
                          {isSelected
                            ? <CheckSquare className="w-4 h-4 text-blue-600" />
                            : <Square className="w-4 h-4 text-slate-300" />}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={e => { e.stopPropagation(); setTimelinePatient(p); }}
                          className="text-left hover:text-blue-600 transition-colors"
                        >
                          <div className="font-medium text-slate-800 hover:underline underline-offset-2">{p.name}</div>
                          <div className="text-xs text-slate-400 mt-0.5">{p.mrn}</div>
                        </button>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {p.age}<span className="text-slate-400 text-xs ml-1">{p.gender}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-100">
                          {p.condition}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-56">
                        <div className="truncate" title={p.diagnosis}>{p.diagnosis}</div>
                        {p.hba1c !== undefined && (
                          <div className={`text-xs font-medium mt-0.5 ${
                            p.hba1c >= 10 ? 'text-red-600' : p.hba1c >= 8 ? 'text-amber-500' : 'text-emerald-600'
                          }`}>
                            {p.hba1c >= 10 ? '🔴' : p.hba1c >= 8 ? '🟡' : '🟢'} HbA1c: {p.hba1c}%
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{p.ward}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{formatDate(p.dischargeDate)}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap text-xs">{doctor?.name ?? '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          p.followUpStatus === 'scheduled'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-400 border border-slate-200'
                        }`}>
                          {p.followUpStatus === 'scheduled' ? 'Scheduled' : 'None'}
                        </span>
                      </td>
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <button
                          onClick={() => setBookingPatient(p)}
                          disabled={!canBook}
                          title={!canBook ? `Requires Doctor or Nurse role` : undefined}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                            p.followUpStatus === 'scheduled'
                              ? 'border border-blue-200 text-blue-600 hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed'
                              : 'border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed'
                          }`}
                        >
                          <CalendarPlus className="w-3 h-3" />
                          {p.followUpStatus === 'scheduled' ? 'Reschedule' : 'Book'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {/* Bulk action bar */}
        <BulkActionBar />
      </div>

      {/* Booking modal */}
      {bookingPatient && (
        <BookingModal patient={bookingPatient} onClose={() => setBookingPatient(null)} />
      )}
      {timelinePatient && (
        <PatientTimeline patient={timelinePatient} onClose={() => setTimelinePatient(null)} />
      )}
      {showCsv && <CsvUpload onClose={() => setShowCsv(false)} />}
    </div>
  );
}
