import { Bell, MessageSquare } from 'lucide-react';
import { useStore } from '../store/useStore';

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

const channelBadge: Record<string, string> = {
  SMS:    'bg-green-50 text-green-700 border border-green-200',
  Email:  'bg-blue-50 text-blue-700 border border-blue-200',
  Portal: 'bg-purple-50 text-purple-700 border border-purple-200',
};
const sourceBadge = (source: string) =>
  source === 'Manual'
    ? 'bg-purple-50 text-purple-700 border border-purple-200'
    : 'bg-sky-50 text-sky-700 border border-sky-200';

export default function NotificationsPage() {
  const { notifications, patients, doctors } = useStore();

  // Newest first
  const sorted = [...notifications].sort((a, b) => b.sentAt.localeCompare(a.sentAt));

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">Notifications</h1>
        <p className="text-sm text-slate-500 mt-0.5">{notifications.length} notification{notifications.length !== 1 ? 's' : ''}</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {sorted.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
              <Bell className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium">No notifications sent yet</p>
            <p className="text-sm text-slate-400">Notifications appear here as follow-ups are booked</p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {sorted.map(n => {
              const patient = patients.find(p => p.id === n.patientId);
              const doctor  = doctors.find(d => d.id === n.doctorId);
              const toName  = doctor?.fullName ?? patient?.name ?? n.doctorId ?? n.patientId ?? '—';
              return (
                <li key={n.id} className="px-5 py-4 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <MessageSquare className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-slate-800">To: {toName}</span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${channelBadge[n.channel] ?? channelBadge['Portal']}`}>
                          {n.channel}
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${sourceBadge(n.source)}`}>
                          {n.source}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                      <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                        <span>{formatDateTime(n.sentAt)}</span>
                        {n.batchId && <span>· Batch: <span className="font-mono">{n.batchId}</span></span>}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
