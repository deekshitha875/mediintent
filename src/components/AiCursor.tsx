/**
 * Animated AI Cursor — Differentiator 1
 * A glowing dot that moves to whichever row the executor is currently acting on.
 * Uses a MutationObserver + getBoundingClientRect to follow the highlighted row.
 */
import { useEffect, useRef, useState } from 'react';
import { usePlanStore } from '../store/usePlanStore';

export default function AiCursor() {
  const { highlightedPatientId, phase } = usePlanStore();
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!highlightedPatientId || (phase !== 'running' && phase !== 'clarifying')) {
      setPos(null);
      return;
    }

    function findRow() {
      // The highlighted row has ring-blue-400 class
      const rows = document.querySelectorAll('tr');
      for (const row of rows) {
        if (row.classList.contains('ring-2')) {
          const rect = row.getBoundingClientRect();
          if (rect.width > 0) {
            setPos({ x: rect.left + 12, y: rect.top + rect.height / 2 });
            return;
          }
        }
      }
    }

    // Poll for the row position (it may animate in)
    let attempts = 0;
    function poll() {
      findRow();
      if (++attempts < 10) rafRef.current = requestAnimationFrame(poll);
    }
    rafRef.current = requestAnimationFrame(poll);

    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [highlightedPatientId, phase]);

  if (!pos || (phase !== 'running' && phase !== 'clarifying')) return null;

  return (
    <div
      style={{
        position: 'fixed',
        left: pos.x - 8,
        top: pos.y - 8,
        zIndex: 9999,
        pointerEvents: 'none',
        transition: 'left 0.4s cubic-bezier(0.4,0,0.2,1), top 0.4s cubic-bezier(0.4,0,0.2,1)',
      }}
    >
      {/* Outer ring */}
      <div style={{
        width: 16, height: 16, borderRadius: '50%',
        background: 'rgba(37,99,235,0.15)',
        border: '2px solid rgba(37,99,235,0.6)',
        animation: 'ai-cursor-ping 1s ease infinite',
      }} />
      {/* Inner dot */}
      <div style={{
        position: 'absolute', top: 4, left: 4,
        width: 8, height: 8, borderRadius: '50%',
        background: '#2563eb',
        boxShadow: '0 0 8px rgba(37,99,235,0.8)',
      }} />
    </div>
  );
}
