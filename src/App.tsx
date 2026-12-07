import Navbar from './components/Navbar';
import IntentBar from './components/IntentBar';
import PlanPanel from './components/PlanPanel';
import DevPanel from './components/DevPanel';
import AiCursor from './components/AiCursor';
import { ToastContainer } from './components/Toast';
import PatientsPage from './pages/PatientsPage';
import DoctorsPage from './pages/DoctorsPage';
import AppointmentsPage from './pages/AppointmentsPage';
import NotificationsPage from './pages/NotificationsPage';
import AuditLogPage from './pages/AuditLogPage';
import { useStore } from './store/useStore';
import { usePlanStore } from './store/usePlanStore';
import { useEffect, useRef } from 'react';

const DEV_MODE   = new URLSearchParams(window.location.search).get('dev')   === '1';
const BATCH_LINK = new URLSearchParams(window.location.search).get('batch');

export default function App() {
  const { currentPage, resetDemo } = useStore();
  const { reset: resetPlan } = usePlanStore();
  const prevRoleRef = useRef(useStore.getState().currentRole);

  // Fix 4: cancel plan when role switches — use store object subscribe, not hook
  useEffect(() => {
    const unsub = useStore.subscribe((state, prev) => {
      if (state.currentRole !== prev.currentRole) {
        const { phase, reset } = usePlanStore.getState();
        if (phase === 'running' || phase === 'clarifying' || phase === 'dry-run') {
          reset();
        }
      }
    });
    return unsub;
  }, []);

  function handleResetDemo() {
    resetPlan();
    usePlanStore.getState().setDemoText('');
    resetDemo();
  }

  // Idea 17: open Audit Log if ?batch= param present
  useEffect(() => {
    if (BATCH_LINK) {
      useStore.getState().setPage('Audit Log');
    }
  }, []);

  const page = (() => {
    switch (currentPage) {
      case 'Patients':      return <PatientsPage />;
      case 'Doctors':       return <DoctorsPage />;
      case 'Appointments':  return <AppointmentsPage />;
      case 'Notifications': return <NotificationsPage />;
      case 'Audit Log':     return <AuditLogPage />;
    }
  })();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar onResetDemo={handleResetDemo} />
      <IntentBar />
      <div className="flex flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-screen-xl mx-auto">
            {page}
          </div>
        </main>
        <PlanPanel />
      </div>
      {DEV_MODE && <DevPanel />}
      <AiCursor />
      {/* Fix 13: visible security note for hackathon judges */}
      <div className="fixed bottom-0 left-0 right-0 z-30 text-center py-1 text-xs text-slate-400 bg-white/80 backdrop-blur-sm border-t border-slate-100 pointer-events-none">
        Demo app — synthetic data only · API key is client-side for demo purposes · <span className="font-medium">Not for production use</span>
      </div>
      <ToastContainer />
    </div>
  );
}
