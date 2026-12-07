/**
 * Idea 10 — CSV Upload
 * Drop a CSV with MRN or patient IDs → auto-selects those patients.
 * No library needed — pure FileReader + string parsing.
 */
import { useRef, useState } from 'react';
import { Upload, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { useStore } from '../store/useStore';

type ParseResult = {
  matched: string[];   // patient IDs found
  unmatched: string[]; // MRNs/IDs that didn't match
};

function parseCSV(text: string, patients: { id: string; mrn: string; name: string }[]): ParseResult {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const matched: string[] = [];
  const unmatched: string[] = [];

  for (const line of lines) {
    // Each line may be: MRN, patient ID, or name
    const cells = line.split(',').map(c => c.trim().replace(/^"|"$/g, '').trim());
    for (const cell of cells) {
      if (!cell) continue;
      const byId  = patients.find(p => p.id.toLowerCase()  === cell.toLowerCase());
      const byMrn = patients.find(p => p.mrn.toLowerCase() === cell.toLowerCase());
      const byName= patients.find(p => p.name.toLowerCase().includes(cell.toLowerCase()));
      const found = byId ?? byMrn ?? byName;
      if (found && !matched.includes(found.id)) {
        matched.push(found.id);
      } else if (!found && cell.length > 2) {
        unmatched.push(cell);
      }
    }
  }
  return { matched, unmatched };
}

export default function CsvUpload({ onClose }: { onClose: () => void }) {
  const { patients, _setSelectedIds } = useStore();
  const [result, setResult] = useState<ParseResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function processFile(file: File) {
    if (!file.name.endsWith('.csv') && !file.name.endsWith('.txt')) {
      setResult({ matched: [], unmatched: ['File must be .csv or .txt'] });
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const text = e.target?.result as string;
      const r = parseCSV(text, patients);
      setResult(r);
      if (r.matched.length > 0) {
        _setSelectedIds(new Set(r.matched));
      }
    };
    reader.readAsText(file);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md border border-slate-200 p-6 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-800">Upload Patient List</h2>
            <p className="text-xs text-slate-400 mt-0.5">CSV with patient MRNs, IDs, or names — one per line</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X className="w-4 h-4" /></button>
        </div>

        {/* Drop zone */}
        {!result && (
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              dragging ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-blue-50/50'
            }`}
          >
            <Upload className="w-8 h-8 text-slate-300 mx-auto mb-3" />
            <p className="text-sm font-medium text-slate-600">Drop CSV here or click to browse</p>
            <p className="text-xs text-slate-400 mt-1">MRN-2026-10450, P001, Ravi Kumar</p>
            <input ref={fileRef} type="file" accept=".csv,.txt" className="hidden" onChange={handleChange} />
          </div>
        )}

        {/* Result */}
        {result && (
          <div className="flex flex-col gap-3">
            {result.matched.length > 0 && (
              <div className="flex items-start gap-2 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-emerald-800">{result.matched.length} patients selected</p>
                  <p className="text-xs text-emerald-600 mt-0.5">
                    {patients.filter(p => result.matched.includes(p.id)).map(p => p.name).join(', ')}
                  </p>
                </div>
              </div>
            )}
            {result.unmatched.length > 0 && (
              <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl p-3">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-amber-800">{result.unmatched.length} not found</p>
                  <p className="text-xs text-amber-600 mt-0.5">{result.unmatched.slice(0, 5).join(', ')}</p>
                </div>
              </div>
            )}
            {result.matched.length === 0 && result.unmatched.length === 0 && (
              <p className="text-sm text-slate-500 text-center py-4">No patient data found in file.</p>
            )}
            <div className="flex gap-2">
              <button onClick={onClose}
                className="flex-1 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors">
                Done
              </button>
              <button onClick={() => { setResult(null); if (fileRef.current) fileRef.current.value = ''; }}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 transition-colors">
                Upload Another
              </button>
            </div>
          </div>
        )}

        {/* Sample format */}
        {!result && (
          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Example CSV format:</p>
            <pre className="text-xs text-slate-400 font-mono leading-relaxed">MRN-2026-10450
MRN-2026-10457
P003
Ravi Kumar</pre>
          </div>
        )}
      </div>
    </div>
  );
}
