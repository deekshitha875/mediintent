import { useState, useRef, useEffect } from 'react';
import { Sparkles, ArrowRight, Wifi, WifiOff, Loader2, Clock, FlaskConical, History, X } from 'lucide-react';
import { planIntentWithGemini, getLastFailReason } from '../planner/geminiPlanner';
import { CLARIFICATION_OPTIONS, planIntent as hardcodedPlanIntent } from '../planner/hardcodedPlans';
import { usePlanStore } from '../store/usePlanStore';
import { isPlan, isClarification, isUnrecognised } from '../planner/types';
import VoiceButton from './VoiceButton';

const CHIPS = [
  'Schedule follow-ups for all diabetic patients discharged last week and notify their doctors',
  'Show all patients discharged this week',
  'Book follow-ups',
  'Show me patients with typhoid',
  'Diabetic patients follow-up book cheyyandi last week discharge ayina',
];

const SUGGESTION_PATTERNS: Array<{ match: RegExp; suggestion: string }> = [
  { match: /diabet/i,         suggestion: 'Schedule follow-ups for all diabetic patients discharged last week and notify their doctors' },
  { match: /follow.?up/i,     suggestion: 'Schedule follow-ups for all diabetic patients discharged last week and notify their doctors' },
  { match: /discharg/i,       suggestion: 'Show all patients discharged this week' },
  { match: /typhoid|typoid/i, suggestion: 'Show me patients with typhoid' },
  { match: /heart/i,          suggestion: 'Show patients with heart failure discharged last 14 days' },
  { match: /notify|notif/i,   suggestion: 'Notify doctors about diabetic patients discharged last week' },
  { match: /book|appoint/i,   suggestion: 'Book follow-ups for diabetic patients discharged last 7 days' },
];

const MAX_INPUT = 500;

function env(key: string): string {
  return (import.meta as unknown as { env: Record<string, string> }).env[key] ?? '';
}

export default function IntentBar() {
  const [text, setText]               = useState('');
  const [errorMsg, setErrorMsg]       = useState('');
  const [isLoading, setIsLoading]     = useState(false);
  const [slowWarning, setSlowWarning] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [suggestion, setSuggestion]   = useState('');
  const inputRef   = useRef<HTMLInputElement>(null);
  const runningRef = useRef(false);
  const historyRef = useRef<HTMLDivElement>(null);

  const {
    phase, setPlan, setPhase, reset, setPlannerMode, plannerMode,
    demoText, setPlannerResponseMs, whatIfMode, setWhatIfMode,
    intentHistory, plannerResponseMs,
  } = usePlanStore();
  const busy = phase === 'running' || phase === 'dry-run' || phase === 'clarifying' || isLoading;

  // Sync with DemoMode typewriter
  useEffect(() => { if (demoText) setText(demoText); }, [demoText]);

  // Close history on outside click
  useEffect(() => {
    function h(e: MouseEvent) {
      if (historyRef.current && !historyRef.current.contains(e.target as Node)) setShowHistory(false);
    }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Autocomplete suggestion
  useEffect(() => {
    if (!text.trim() || text.length < 4) { setSuggestion(''); return; }
    const hit = SUGGESTION_PATTERNS.find(p => p.match.test(text));
    setSuggestion(hit && hit.suggestion !== text ? hit.suggestion : '');
  }, [text]);

  // Keyboard shortcuts (silent — no UI hints shown)
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Tab' && suggestion && document.activeElement === inputRef.current) {
        e.preventDefault();
        setText(suggestion);
        setSuggestion('');
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [suggestion]);

  async function handleRun() {
    if (runningRef.current || busy) return;
    if (!text.trim()) { setErrorMsg('Please type what you need first.'); inputRef.current?.focus(); return; }
    if (text.trim().length > MAX_INPUT) { setErrorMsg(`Request too long. Keep it under ${MAX_INPUT} characters.`); return; }

    runningRef.current = true;
    setErrorMsg('');
    setSuggestion('');
    setIsLoading(true);
    setSlowWarning(false);
    reset();
    setPhase('planning');

    const slowTimer = setTimeout(() => setSlowWarning(true), 2000);
    const t0 = Date.now();

    try {
      const { result, mode } = await planIntentWithGemini(text.trim());
      const ms = Date.now() - t0;
      clearTimeout(slowTimer);
      setSlowWarning(false);
      setPlannerMode(mode);
      setPlannerResponseMs(ms);

      if (isPlan(result)) {
        setPlan(result);
        setPhase('dry-run');
      } else if (isClarification(result)) {
        setPlan({ id: 'CLARIFY', intent: text.trim(), steps: [] });
        setPhase('dry-run');
        usePlanStore.getState().setClarification({
          stepId: 'intent',
          question: result.question,
          yesLabel: result.options[0]?.label ?? 'Option 1',
          noLabel:  result.options[1]?.label ?? 'Option 2',
          onYes: async () => {
            usePlanStore.getState().setClarification(null);
            setPhase('planning');
            setIsLoading(true);
            runningRef.current = true;
            try {
              const label = result.options[0]?.label ?? '';
              const { result: r2, mode: m2 } = await planIntentWithGemini(text.trim(), `User selected: "${label}"`);
              setPlannerMode(m2);
              if (isPlan(r2)) { setPlan(r2); setPhase('dry-run'); }
              else {
                const fb = CLARIFICATION_OPTIONS['diabetic-7d']?.(text.trim()) ?? hardcodedPlanIntent(text.trim());
                if (isPlan(fb)) { setPlan(fb); setPhase('dry-run'); } else reset();
              }
            } catch { reset(); }
            finally { setIsLoading(false); runningRef.current = false; }
          },
          onNo: async () => {
            usePlanStore.getState().setClarification(null);
            setPhase('planning');
            setIsLoading(true);
            runningRef.current = true;
            try {
              const label = result.options[1]?.label ?? '';
              const { result: r2, mode: m2 } = await planIntentWithGemini(text.trim(), `User selected: "${label}"`);
              setPlannerMode(m2);
              if (isPlan(r2)) { setPlan(r2); setPhase('dry-run'); }
              else {
                const fb = CLARIFICATION_OPTIONS['all-7d']?.(text.trim()) ?? hardcodedPlanIntent(text.trim());
                if (isPlan(fb)) { setPlan(fb); setPhase('dry-run'); } else reset();
              }
            } catch { reset(); }
            finally { setIsLoading(false); runningRef.current = false; }
          },
        });
      } else if (isUnrecognised(result)) {
        reset();
        setErrorMsg(result.message);
      }
    } catch (err) {
      clearTimeout(slowTimer);
      setSlowWarning(false);
      reset();
      setErrorMsg('Something went wrong. Please try again.');
      console.error('[IntentBar] error:', err);
    } finally {
      setIsLoading(false);
      runningRef.current = false;
    }
  }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleRun();
    }
    if (e.key === 'Escape') setShowHistory(false);
  }

  function fillChip(chip: string) {
    setText(chip);
    setErrorMsg('');
    setSuggestion('');
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  const hasApiKey  = !!env('VITE_GROQ_API_KEY');
  const isAI       = hasApiKey && plannerMode === 'ai';
  const failReason = getLastFailReason();
  const badgeTitle = isAI
    ? `Groq AI · ${plannerResponseMs ? `${plannerResponseMs}ms` : 'ready'}`
    : failReason ? `Offline mode — ${failReason}` : 'Offline mode — rule-based planner';

  const tooLong = text.length > MAX_INPUT;

  return (
    <div className="border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
      <div className="max-w-screen-xl mx-auto flex flex-col gap-3">

        {/* ── Input row ── */}
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            {isLoading
              ? <Loader2  className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-500 animate-spin pointer-events-none" />
              : <Sparkles className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-blue-400 pointer-events-none" />
            }
            <input
              ref={inputRef}
              type="text"
              value={text}
              onChange={e => { setText(e.target.value); setErrorMsg(''); }}
              onKeyDown={handleKey}
              onFocus={() => intentHistory.length > 0 && setShowHistory(true)}
              placeholder="Tell MediIntent what you need…  e.g. Schedule follow-ups for diabetic patients discharged last week"
              disabled={busy}
              className={`w-full pl-9 pr-4 py-2.5 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent disabled:opacity-50 ${
                tooLong ? 'border-red-300 bg-red-50 focus:ring-red-400' : 'border-slate-200 bg-slate-50 focus:ring-blue-500'
              }`}
            />
          </div>

          <VoiceButton disabled={busy} onTranscript={(t, final) => { setText(t); if (final) setTimeout(() => handleRun(), 100); }} />

          {/* History */}
          {intentHistory.length > 0 && (
            <div className="relative" ref={historyRef}>
              <button onClick={() => setShowHistory(o => !o)} disabled={busy} title="Recent intents"
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:border-blue-300 hover:text-blue-600 disabled:opacity-40 transition-colors">
                <History className="w-4 h-4" />
              </button>
              {showHistory && (
                <div className="absolute right-0 top-full mt-1 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1 max-h-56 overflow-y-auto">
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Recent</span>
                    <button onClick={() => { usePlanStore.getState().clearIntentHistory(); setShowHistory(false); }} className="text-xs text-red-500 hover:text-red-700">Clear</button>
                  </div>
                  {intentHistory.map(h => (
                    <button key={h.id} onClick={() => { fillChip(h.text); setShowHistory(false); }}
                      className="w-full text-left px-3 py-2 hover:bg-blue-50 transition-colors">
                      <p className="text-sm text-slate-700 truncate">{h.text}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{new Date(h.ts).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })} · {h.patientsScheduled > 0 ? `${h.patientsScheduled} scheduled` : 'read-only'}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Run button */}
          <button
            onClick={handleRun}
            disabled={!text.trim() || busy || tooLong}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
          >
            {isLoading ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Thinking…</> : <><ArrowRight className="w-3.5 h-3.5" />Run</>}
          </button>
        </div>

        {/* ── Chips + badges row ── */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex flex-wrap gap-2">
            {CHIPS.map(chip => (
              <button key={chip} onClick={() => fillChip(chip)} disabled={busy}
                className="text-xs px-3 py-1 rounded-full border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                {chip.length > 52 ? chip.slice(0, 49) + '…' : chip}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* What-if toggle */}
            <button onClick={() => setWhatIfMode(!whatIfMode)}
              title={whatIfMode ? 'What-If ON — no changes saved' : 'Simulate without saving'}
              className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border transition-all ${
                whatIfMode ? 'bg-purple-50 border-purple-300 text-purple-700' : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-purple-200 hover:text-purple-600'
              }`}>
              <FlaskConical className="w-3 h-3" />{whatIfMode ? 'What-If ON' : 'Simulate'}
            </button>

            {/* Planner badge */}
            <div title={badgeTitle}
              className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border cursor-default select-none ${
                isAI ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}>
              {isAI
                ? <><Wifi className="w-3 h-3" />AI planner{plannerResponseMs ? <span className="ml-1 opacity-70"><Clock className="w-2.5 h-2.5 inline mr-0.5" />{plannerResponseMs}ms</span> : null}</>
                : <><WifiOff className="w-3 h-3" />Offline mode</>
              }
            </div>
          </div>
        </div>

        {/* Tab hint */}
        {suggestion && !busy && (
          <p className="text-xs text-slate-400 -mt-1 ml-1">
            Suggestion: <span className="text-slate-500 italic">{suggestion.length > 70 ? suggestion.slice(0, 67) + '…' : suggestion}</span>
            <span className="ml-2 text-blue-500 font-medium">Tab to accept</span>
          </p>
        )}

        {/* Warnings & errors */}
        {slowWarning && (
          <p className="text-xs text-amber-600 flex items-center gap-1">
            <span className="animate-pulse">⏳</span> Taking longer than usual — falling back to rule-based planner if needed…
          </p>
        )}
        {errorMsg && (
          <div className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-start gap-2">
            <span className="flex-1">{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="text-slate-400 hover:text-slate-600"><X className="w-3.5 h-3.5" /></button>
          </div>
        )}
        {whatIfMode && (
          <p className="text-xs text-purple-500 font-medium">⚗ Simulation mode — no data changes will be saved</p>
        )}
      </div>
    </div>
  );
}
