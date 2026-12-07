import { Stethoscope, CalendarDays } from 'lucide-react';
import { useStore } from '../store/useStore';

function formatDateShort(iso: string) {
  return new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
}

export default function DoctorsPage() {
  const { doctors, slots } = useStore();

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Doctors</h1>
        <p className="text-sm text-slate-500 mt-0.5">{doctors.length} doctors — upcoming availability</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {doctors.map((doc) => {
          const docSlots = slots.filter((s) => s.doctorId === doc.id);
          const freeSlots = docSlots.filter((s) => !s.booked);
          const bookedSlots = docSlots.filter((s) => s.booked);

          // Group by date
          const byDate = docSlots.reduce<Record<string, typeof docSlots>>((acc, slot) => {
            if (!acc[slot.date]) acc[slot.date] = [];
            acc[slot.date].push(slot);
            return acc;
          }, {});

          const sortedDates = Object.keys(byDate).sort();

          return (
            <div key={doc.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Doctor header */}
              <div className="p-5 border-b border-slate-100">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                    <Stethoscope className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-800">{doc.fullName}</div>
                    <div className="text-sm text-blue-600 font-medium">{doc.specialty}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{doc.dept}</div>
                  </div>
                </div>

                {/* Slot summary */}
                <div className="flex gap-3 mt-4">
                  <div className={`flex-1 rounded-xl p-3 text-center ${freeSlots.length === 0 ? 'bg-red-50' : 'bg-emerald-50'}`}>
                    <div className={`text-xl font-bold ${freeSlots.length === 0 ? 'text-red-600' : 'text-emerald-700'}`}>{freeSlots.length}</div>
                    <div className={`text-xs font-medium mt-0.5 ${freeSlots.length === 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                      {freeSlots.length === 0 ? '⚠ Fully Booked' : 'Free Slots'}
                    </div>
                  </div>
                  <div className="flex-1 bg-slate-50 rounded-xl p-3 text-center">
                    <div className="text-xl font-bold text-slate-500">{bookedSlots.length}</div>
                    <div className="text-xs text-slate-400 font-medium mt-0.5">Booked</div>
                  </div>
                  <div className="flex-1 bg-blue-50 rounded-xl p-3 text-center">
                    <div className="text-xl font-bold text-blue-700">{docSlots.length}</div>
                    <div className="text-xs text-blue-600 font-medium mt-0.5">Total</div>
                  </div>
                </div>
              </div>

              {/* Slot grid by date */}
              <div className="p-4 flex flex-col gap-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                  <CalendarDays className="w-3.5 h-3.5" />
                  Upcoming Slots
                </div>
                {sortedDates.map((date) => {
                  const daySlots = byDate[date];
                  return (
                    <div key={date}>
                      <div className="text-xs font-medium text-slate-500 mb-1.5">{formatDateShort(date)}</div>
                      <div className="flex flex-wrap gap-1.5">
                        {daySlots.map((slot) => (
                          <span
                            key={slot.id}
                            title={slot.booked ? 'Booked' : 'Available'}
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${
                              slot.booked
                                ? 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {slot.time}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
