import { ClipboardList, Download } from 'lucide-react';
import { useStore } from '../store/useStore';

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
}

const resultBadge: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  blocked: 'bg-amber-50 text-amber-700 border border-amber-200',
  failed:  'bg-red-50 text-red-600 border border-red-200',
};

const roleBadge: Record<string, string> = {
  Doctor: 'bg-blue-50 text-blue-700 border border-blue-200',
  Nurse:  'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Intern: 'bg-amber-50 text-amber-700 border border-amber-200',
};

export default function AuditLogPage() {
  const { auditLog } = useStore();

  function downloadJson() {
    const blob = new Blob([JSON.stringify(auditLog, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mediintent-audit-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Audit Log</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {auditLog.length} entr{auditLog.length !== 1 ? 'ies' : 'y'}
          </p>
        </div>
        {auditLog.length > 0 && (
          <button
            onClick={downloadJson}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Export JSON
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {auditLog.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center">
              <ClipboardList className="w-7 h-7 text-slate-400" />
            </div>
            <p className="text-slate-600 font-medium">No audit entries yet</p>
            <p className="text-sm text-slate-400">
              Every action — including blocked attempts — will be logged here
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">ID</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">Time</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Role</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Action</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Params</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Result</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Reason</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600 whitespace-nowrap">Batch</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-600">Source</th>                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLog.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50 transition-colors align-top">
                    <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {entry.id}
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap font-mono text-xs">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${roleBadge[entry.role] ?? ''}`}>
                        {entry.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700 whitespace-nowrap">
                      {entry.action}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <pre className="text-xs text-slate-500 whitespace-pre-wrap font-mono leading-relaxed">
                        {JSON.stringify(entry.params, null, 1)}
                      </pre>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize ${resultBadge[entry.result] ?? ''}`}>
                        {entry.result}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-sm">
                      <span className="text-xs leading-relaxed">{entry.reason}</span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-400 whitespace-nowrap">
                      {entry.batchId}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                        entry.source === 'Manual'
                          ? 'bg-purple-50 text-purple-700 border border-purple-200'
                          : 'bg-sky-50 text-sky-700 border border-sky-200'
                      }`}>
                        {entry.source}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
