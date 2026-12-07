import { useState, useRef, useEffect, useCallback } from 'react';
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
  'Diabetic patients ke follow-up book karo jo last week discharge hue',
  'Diabetic patients follow-up book cheyyandi last week discharge ayina',
];

// Idea 16: autocomplete suggestions based on what's being typed
const SUGGESTION_PATTERNS: Array<{ match: RegExp; suggestion: string }> = [
  { match: /diabet/i,       suggestion: 'Show diabetic patients discharged last week' },
  { match: /follow.?up/i,   suggestion: 'Schedule follow-ups for all diabetic patients discharged last week and notify their doctors' },
  { match: /discharg/i,     suggestion: 'Show all patients discharged this week' },
  { match: /typhoid|typoid/i, suggestion: 'Show me patients with typhoid' },
  { match: /heart/i,        suggestion: 'Show patients with heart failure discharged last 14 days' },
  { match: /notify|notif/i, suggestion: 'Notify doctors about diabetic patients discharged last week' },
  { match: /book|appoint/i, suggestion: 'Book follow-ups for diabetic patients discharged last 7 days' },
  { match: /dr\.?\s*rao|rao/i, suggestion: 'Show patients assigned to Dr. Rao discharged this week' },
];

const MAX_INPUT = 500;

function env(key: string): string {
  return (import.meta as unknown as { env: Record<string, string> }).env[key] ?? '';
}

export default function IntentBar() {
  const [text, setText]             = useState('');
  const [errorMsg, setErrorMsg]     = useState('');
  const [isLoading, setIsLoading]   = useState(false);
  const [slowWarning, setSlowWarning] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [suggestion, setSuggestion] = useState('');
  const inputRef   = useRef<HTMLTextAreaElement>(null);
  const runningRef = useRef(false);
  const historyRef = useRef<HTMLDivElement>(null);

  const {
    phase, setPlan, setPhase, reset, setPlannerMode, plannerMode,
    demoText, setPlannerResponseMs, whatIfMode, setWhatIfMode,
    intentHistory, addIntentHistory,
  } = usePlanStore();
  const busy = phase === 'running' || phase === 'dry-run' || phase === 'clarifying' || isLoading;

  // Sync with DemoMode typewriter
  useEffect(() => { if (demoText) setText(demoText); }, [demoText]);

  // Close history on outside click
  useEffect(() => {
    function h(e: MouseEvent) {
      if (historyRef.current && !historyRef.current.contains(e.target as Node)) {
        setShowHistory(false);
      }
    }
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Idea 16: autocomplete suggestion as user types
  useEffect(() => {
    if (!text.trim() || text.length < 4) { setSuggestion(''); return; }
    const hit = SUGGESTION_PATTERNS.find(p => p.match.test(text));
    setSuggestion(hit && hit.suggestion !== text ? hit.suggestion : '');
  }, [text]);

  // Idea 12: global keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      // / to focus intent bar (when not already in an input)
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        inputRef.current?.focus();
      }
      // Ctrl+Z for undo last batch
      if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        const { batchId: lastBatch, phase: ph } = usePlanStore.getState();
        if (ph === 'done' && lastBatch) {
          e.preventDefault();
          const { runAction } = require('../actions/runAction');
          runAction('undoBatch', { batchId: lastBatch }, `KB-UNDO-${lastBatch}`, 'Manual');
          reset();
        }
      }
      // Ctrl+Enter to approve & run
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
        const ph = usePlanStore.getState().phase;
        if (ph === 'dry-run') {
          e.preventDefault();
          const plan = usePlanStore.getState().plan;
          if (plan) {
            import('../executor/executePlan').then(m => m.executePlan(plan));
          }
        }
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [reset]);

  async function handleRun() {
    if (runningRef.current || busy) return;
    if (!text.trim()) { setErrorMsg('Please type what you need first.'); inputRef.current?.focus(); return; }
    if (text.trim().length > MAX_INPUT) { setErrorMsg(`Request too long (${text.trim().length} chars). Keep it under ${MAX_INPUT} characters.`); return; }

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
    if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      handleRun();
    }
    // Tab to accept suggestion
    if (e.key === 'Tab' && suggestion) {
      e.preventDefault();
      setText(suggestion);
      setSuggestion('');
    }
    // Escape closes history
    if (e.key === 'Escape') setShowHistory(false);
  }

  function fillChip(chip: string) {
    setText(chip);
    setErrorMsg('');
    setSuggestion('');
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  const hasApiKey   = !!env('VITE_GROQ_API_KEY');
  const isAI        = hasApiKey && plannerMode === 'ai';
  const failReason  = getLastFailReason();
  const { plannerResponseMs } = usePlanStore();
  const badgeTitle  = isAI
    ? `Groq AI · ${plannerResponseMs ? `${plannerResponseMs}ms` : 'ready'}`
    : failReason ? `Offline mode — ${failReason}` : 'Offline mode — rule-based planner';

  const charCount = text.length;
  const tooLong   = charCount > MAX_INPUT;

  return (
    <div className="border-b border-slate-200 bg-white px-6 py-3 shadow-sm">
      <div className="max-w-screen-xl mx-auto">

        {/* Input row */}
        <div className="flex items-start gap-3">
          <div className="flex-1 relative">
            {isLoading
              ? <Loader2  className="absolute left-3 top-3 w-4 h-4 text-blue-500 animate-spin pointer-events-none" />
              : <Sparkles className="absolute left-3 top-3 w-4 h-4 text-blue-400 pointer-events-none" />
            }
            <textarea
              ref={inputRef}
              rows={1}
              value={text}
              onChange={e => { setText(e.target.value); setErrorMsg(''); }}
              onKeyDown={handleKey}
              onFocus={() => intentHistory.length > 0 && setShowHistory(true)}
              placeholder="Tell MediIntent what you need… (press / to focus)"
              disabled={busy}
              className={`w-full resize-none pl-9 pr-4 py-2.5 rounded-xl border text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:border-transparent disabled:opacity-50 leading-snug ${
                tooLong
                  ? 'border-red-300 bg-red-50 focus:ring-red-400'
                  : 'border-slate-200 bg-slate-50 focus:ring-blue-500'
              }`}
            />
            {/* Idea 16: autocomplete ghost text */}
            {suggestion && !busy && (
              <div className="absolute left-9 top-2.5 pointer-events-none text-sm text-transparent">
                <span className="invisible">{text}</span>
                <span className="text-slate-300">{suggestion.slice(text.length)}</span>
              </div>
            )}
          </div>

          <VoiceButton disabled={busy} onTranscript={(t, final) => { setText(t); if (final) setTimeout(() => handleRun(), 100); }} />

          {/* Idea 9: history button */}
          {intentHistory.length > 0 && (
            <div className="relative mt-0.5" ref={historyRef}>
              <button
                onClick={() => setShowHistory(o => !o)}
                disabled={busy}
                title="Intent history"
                className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 hover:border-blue-300 hover:text-blue-600 disabled:opacity-40 transition-colors"
              >
                <History className="w-4 h-4" />
              </button>
              {showHistory && (
                <div className="absolute right-0 top-full mt-1 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 py-1 max-h-64 overflow-y-auto">
                  <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Recent intents</span>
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

          {/* Run */}
          <button
            onClick={handleRun}
            disabled={!text.trim() || busy || tooLong}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0 mt-0.5"
          >
            {isLoading ? <><Loader2 className="w-3.5 h-3.5 animate-spin" />Thinking…</> : <><ArrowRight className="w-3.5 h-3.5" />Run</>}
          </button>
        </div>

        {/* Tab hint for suggestion */}
        {suggestion && !busy && (
          <p className="text-xs text-slate-400 mt-1 ml-9">Press <kbd className="px-1 py-0.5 rounded bg-slate-100 text-slate-500 text-xs">Tab</kbd> to accept: <span className="text-slate-500 italic">{suggestion.length > 60 ? suggestion.slice(0, 57) + '…' : suggestion}</span></p>
        )}

        {/* Char counter */}
        {charCount > MAX_INPUT * 0.8 && (
          <p className={`text-xs mt-1 text-right ${tooLong ? 'text-red-500 font-semibold' : 'text-slate-400'}`}>{charCount}/{MAX_INPUT}</p>
        )}

        {/* Chips + badges row */}
        <div className="flex items-center justify-between mt-2.5 gap-3 flex-wrap">
          <div className="flex flex-wrap gap-2">
            {CHIPS.map(chip => (
              <button key={chip} onClick={() => fillChip(chip)} disabled={busy}
                className="text-xs px-3 py-1 rounded-full border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed">
                {chip.length > 55 ? chip.slice(0, 52) + '…' : chip}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {/* Idea 13: What-if mode toggle */}
            <button
              onClick={() => setWhatIfMode(!whatIfMode)}
              title={whatIfMode ? 'What-If mode ON — changes will not be saved' : 'Enable What-If simulation mode'}
              className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border transition-all ${
                whatIfMode
                  ? 'bg-purple-50 border-purple-300 text-purple-700'
                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:border-purple-200 hover:text-purple-600'
              }`}
            >
              <FlaskConical className="w-3 h-3" />{whatIfMode ? 'What-If ON' : 'Simulate'}
            </button>

            {/* Idea 14: response time + planner badge */}
            <div title={badgeTitle}
              className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border flex-shrink-0 cursor-default select-none ${
                isAI ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-amber-50 border-amber-200 text-amber-700'
              }`}>
              {isAI
                ? <><Wifi className="w-3 h-3" />AI planner{plannerResponseMs ? <span className="ml-1 opacity-70"><Clock className="w-2.5 h-2.5 inline" /> {plannerResponseMs}ms</span> : null}</>
                : <><WifiOff className="w-3 h-3" />Offline mode</>
              }
            </div>
          </div>
        </div>

        {/* Keyboard shortcut hints */}
        <div className="flex gap-3 mt-1.5 text-xs text-slate-300">
          <span><kbd className="px-1 py-0.5 rounded bg-slate-100 text-slate-400 text-xs">/</kbd> focus</span>
          <span><kbd className="px-1 py-0.5 rounded bg-slate-100 text-slate-400 text-xs">Enter</kbd> run</span>
          <span><kbd className="px-1 py-0.5 rounded bg-slate-100 text-slate-400 text-xs">Ctrl+Enter</kbd> approve</span>
          <span><kbd className="px-1 py-0.5 rounded bg-slate-100 text-slate-400 text-xs">Ctrl+Z</kbd> undo last</span>
          {whatIfMode && <span className="text-purple-400 font-medium">⚗ Simulation mode — no changes saved</span>}
        </div>

        {/* Slow warning */}
        {slowWarning && (
          <p className="text-xs text-amber-600 mt-1 flex items-center gap-1">
            <span className="animate-pulse">⏳</span> Taking longer than usual — will fall back to rule-based planner if needed…
          </p>
        )}

        {/* Error message */}
        {errorMsg && (
          <div className="mt-2 text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-start gap-2">
            <span className="flex-1">{errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="text-slate-400 hover:text-slate-600 flex-shrink-0"><X className="w-3.5 h-3.5" /></button>
          </div>
        )}
      </div>
    </div>
  );
}
