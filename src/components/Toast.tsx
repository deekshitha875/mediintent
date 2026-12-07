/**
 * Global toast — imperative API so non-React code can call it.
 * Usage: toast.show("message", "success" | "error" | "info" | "warning")
 */
import { useState, useEffect, useCallback } from 'react';
import { CheckCircle2, XCircle, Info, AlertTriangle, Undo2, X } from 'lucide-react';
import { runAction } from '../actions/runAction';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export type ToastItem = {
  id: number;
  message: string;
  type: ToastType;
  undoBatchId?: string;
};

type Listener = (item: ToastItem) => void;
const listeners: Listener[] = [];
let _counter = 0;

export const toast = {
  show(message: string, type: ToastType = 'info', undoBatchId?: string) {
    const item: ToastItem = { id: ++_counter, message, type, undoBatchId };
    listeners.forEach(fn => fn(item));
  },
};

function ToastCard({ item, onRemove }: { item: ToastItem; onRemove: (id: number) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onRemove(item.id), 4500);
    return () => clearTimeout(t);
  }, [item.id, onRemove]);

  const styles: Record<ToastType, string> = {
    success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    error:   'bg-red-50 border-red-200 text-red-800',
    info:    'bg-blue-50 border-blue-200 text-blue-800',
    warning: 'bg-amber-50 border-amber-200 text-amber-800',
  };
  const Icon = {
    success: CheckCircle2, error: XCircle, info: Info, warning: AlertTriangle,
  }[item.type];

  function handleUndo() {
    if (!item.undoBatchId) return;
    runAction('undoBatch', { batchId: item.undoBatchId }, `UNDO-${item.undoBatchId}`, 'Manual');
    onRemove(item.id);
  }

  return (
    <div className={`flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm font-medium min-w-72 max-w-sm ${styles[item.type]}`}>
      <Icon className="w-4 h-4 mt-0.5 flex-shrink-0" />
      <span className="flex-1">{item.message}</span>
      {item.undoBatchId && (
        <button onClick={handleUndo} className="flex items-center gap-1 text-xs font-semibold underline underline-offset-2 hover:no-underline flex-shrink-0">
          <Undo2 className="w-3 h-3" />Undo
        </button>
      )}
      <button onClick={() => onRemove(item.id)} className="text-current opacity-50 hover:opacity-100 flex-shrink-0">
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export function ToastContainer() {
  const [items, setItems] = useState<ToastItem[]>([]);

  const remove = useCallback((id: number) => {
    setItems(prev => prev.filter(i => i.id !== id));
  }, []);

  useEffect(() => {
    const fn: Listener = (item) => setItems(prev => [...prev, item]);
    listeners.push(fn);
    return () => { const idx = listeners.indexOf(fn); if (idx !== -1) listeners.splice(idx, 1); };
  }, []);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-2 items-end">
      {items.map(item => (
        <ToastCard key={item.id} item={item} onRemove={remove} />
      ))}
    </div>
  );
}
