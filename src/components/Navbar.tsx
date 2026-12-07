import { Activity, RotateCcw, ChevronDown, PlayCircle, Zap } from 'lucide-react';
import { useStore, type Page, type Role } from '../store/useStore';
import { useState, useRef, useEffect } from 'react';
import DemoMode from './DemoMode';

const PAGES: Page[] = ['Patients', 'Doctors', 'Appointments', 'Notifications', 'Audit Log'];
const ROLES: Role[] = ['Doctor', 'Nurse', 'Intern'];

const roleColors: Record<Role, string> = {
  Doctor: 'bg-blue-100 text-blue-700',
  Nurse:  'bg-emerald-100 text-emerald-700',
  Intern: 'bg-amber-100 text-amber-700',
};

export default function Navbar({ onResetDemo }: { onResetDemo?: () => void }) {
  const { currentPage, currentRole, setPage, setRole, resetDemo, savedClicks } = useStore();
  const handleReset = onResetDemo ?? resetDemo;
  const [roleOpen, setRoleOpen]   = useState(false);
  const [demoOpen, setDemoOpen]   = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setRoleOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  return (
    <>
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-screen-2xl mx-auto px-4 h-14 flex items-center gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-bold text-slate-800 tracking-tight">MediIntent</span>
          </div>

          {/* Page tabs */}
          <nav className="flex items-center gap-1 flex-1 overflow-x-auto">
            {PAGES.map(page => (
              <button
                key={page}
                onClick={() => setPage(page)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  currentPage === page
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                }`}
              >
                {page}
              </button>
            ))}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Saved clicks counter — Idea 18 */}
            {savedClicks > 0 && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold" title="Manual clicks saved by MediIntent this session">
                <Zap className="w-3 h-3" />
                Saved {savedClicks} clicks today
              </div>
            )}

            {/* Demo Mode */}
            <button
              onClick={() => setDemoOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-all"
            >
              <PlayCircle className="w-3.5 h-3.5" />Demo
            </button>

            {/* Role switcher */}
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setRoleOpen(o => !o)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${roleColors[currentRole]} hover:opacity-80`}
              >
                {currentRole}
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {roleOpen && (
                <div className="absolute right-0 top-full mt-1 w-36 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-50">
                  {ROLES.map(r => (
                    <button
                      key={r}
                      onClick={() => { setRole(r); setRoleOpen(false); }}
                      className={`w-full text-left px-3 py-2 text-sm font-medium transition-all ${
                        r === currentRole ? 'bg-blue-50 text-blue-700' : 'text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Reset Demo */}
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 border border-slate-200 transition-all"
            >
              <RotateCcw className="w-3.5 h-3.5" />Reset Demo
            </button>
          </div>
        </div>
      </header>

      {demoOpen && <DemoMode onClose={() => setDemoOpen(false)} />}
    </>
  );
}
