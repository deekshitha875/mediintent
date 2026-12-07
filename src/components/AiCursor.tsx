/**
 * Animated AI Cursor — Differentiator 1
 * Glowing dot that follows the highlighted row.
 * Scrolls the main container AND the table wrapper so the row is always visible.
 */
import { useEffect, useRef, useState } from 'react';
import { usePlanStore } from '../store/usePlanStore';

export default function AiCursor() {
  const { highlightedPatientId, phase } = usePlanStore();
  const [pos, setPos]      = useState<{ x: number; y: number } | null>(null);
  const rafRef             = useRef<number | null>(null);
  const lastRowRef         = useRef<Element | null>(null);

  useEffect(() => {
    if (!highlightedPatientId || (phase !== 'running' && phase !== 'clarifying')) {
      setPos(null);
      lastRowRef.current = null;
      return;
    }

    function findAndTrack() {
      const rows = document.querySelectorAll('tr');
      for (const row of rows) {
        if (row.classList.contains('ring-2')) {
          const rect = row.getBoundingClientRect();
          if (rect.width > 0) {
            // Update cursor position to left edge of the row
            setPos({ x: rect.left + 12, y: rect.top + rect.height / 2 });

            // Only scroll if this is a new row
            if (lastRowRef.current !== row) {
              lastRowRef.current = row;

              // 1. Scroll the table wrapper (div.tw / overflow-y:auto inside the panel)
              row.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });

              // 2. Also scroll the main <main> container so the table is visible
              const main = document.querySelector('main');
              if (main) {
                const tablePanel = row.closest('.panel') as HTMLElement | null;
                if (tablePanel) {
                  const panelTop = tablePanel.getBoundingClientRect().top + main.scrollTop - 80;
                  main.scrollTo({ top: panelTop, behavior: 'smooth' });
                }
              }
            }
            return;
          }
        }
      }
    }

    let attempts = 0;
    function poll() {
      findAndTrack();
      if (++attempts < 15) rafRef.current = requestAnimationFrame(poll);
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
        top:  pos.y - 8,
        zIndex: 9999,
        pointerEvents: 'none',
        transition: 'left 0.35s cubic-bezier(0.4,0,0.2,1), top 0.35s cubic-bezier(0.4,0,0.2,1)',
      }}
    >
      {/* Outer pulsing ring */}
      <div style={{
        width: 20, height: 20, borderRadius: '50%',
        background: 'rgba(37,99,235,0.12)',
        border: '2px solid rgba(37,99,235,0.7)',
        animation: 'ai-cursor-ping 0.9s ease infinite',
      }} />
      {/* Inner solid dot */}
      <div style={{
        position: 'absolute', top: 5, left: 5,
        width: 10, height: 10, borderRadius: '50%',
        background: '#2563eb',
        boxShadow: '0 0 10px 3px rgba(37,99,235,0.7)',
      }} />
    </div>
  );
}
