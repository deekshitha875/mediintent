/**
 * LLM Planner — Groq (llama-3.3-70b-versatile)
 * Validation, retry-once, 5 s timeout, and fallback to the rule-based
 * planner are all preserved exactly from Phase 4.
 */

import { planIntent as hardcodedPlanIntent } from './hardcodedPlans';
import { SYSTEM_PROMPT, VALID_CONDITIONS, VALID_PAGES, DOCTOR_CONTEXT } from './plannerContext';
import type { Plan, PlanResult, ClarificationRequest } from './types';

// ── Shared response shape (same for Groq and Gemini) ─────────────────────────
type LLMRawPlan = {
  type: 'plan';
  steps: Array<{ action: string; params: Record<string, unknown>; reason: string }>;
};
type LLMRawClarify = {
  type: 'clarify';
  question: string;
  options: string[];
};
type LLMRawUnsupported = {
  type: 'unsupported';
  message: string;
};
type LLMRaw = LLMRawPlan | LLMRawClarify | LLMRawUnsupported;

// ── Known actions ─────────────────────────────────────────────────────────────
const KNOWN_ACTIONS = new Set([
  'openPage', 'filterPatients', 'selectPatients', 'checkAvailability',
  'bookAppointment', 'reassignDoctor', 'sendNotification', 'undoBatch',
]);

// ── Planner mode — read by IntentBar for the badge ───────────────────────────
export type PlannerMode = 'ai' | 'offline';
let _lastMode: PlannerMode = 'offline';
let _lastFailReason = '';
export function getPlannerMode(): PlannerMode { return _lastMode; }
export function getLastFailReason(): string   { return _lastFailReason; }

// ── Step / plan ID generators ─────────────────────────────────────────────────
let _planCounter = 10000;
let _stepCounter = 10000;
function pid() { return `PLAN-G${String(++_planCounter)}`; }
function sid() { return `SG${String(++_stepCounter)}`;    }

// ─────────────────────────────────────────────────────────────────────────────
// VALIDATION  (unchanged from Gemini version)
// ─────────────────────────────────────────────────────────────────────────────
function validateRaw(raw: unknown): LLMRaw {
  if (!raw || typeof raw !== 'object')
    throw new Error('Response is not a JSON object');
  const r = raw as Record<string, unknown>;
  if (!r.type) throw new Error('Missing "type" field');

  if (r.type === 'plan') {
    if (!Array.isArray(r.steps))
      throw new Error('"steps" must be an array');

    for (const [i, step] of (r.steps as unknown[]).entries()) {
      const s = step as Record<string, unknown>;

      if (!s.action || typeof s.action !== 'string')
        throw new Error(`Step ${i}: "action" must be a string`);
      if (!KNOWN_ACTIONS.has(s.action))
        throw new Error(`Step ${i}: unknown action "${s.action}"`);
      if (!s.params || typeof s.params !== 'object' || Array.isArray(s.params))
        throw new Error(`Step ${i}: "params" must be an object`);
      if (typeof s.reason !== 'string')
        throw new Error(`Step ${i}: "reason" must be a string`);

      if (s.action === 'openPage') {
        const p = s.params as Record<string, unknown>;
        if (!VALID_PAGES.includes(p.page as never))
          throw new Error(`Step ${i}: invalid page "${p.page}"`);
      }

      if (s.action === 'filterPatients') {
        const p = s.params as Record<string, unknown>;
        if (p.condition && !VALID_CONDITIONS.includes(p.condition as never))
          throw new Error(
            `Step ${i}: unknown condition "${p.condition}". Valid: ${VALID_CONDITIONS.join(', ')}`,
          );
        if (p.dischargeWithinDays !== undefined && typeof p.dischargeWithinDays !== 'number')
          throw new Error(`Step ${i}: dischargeWithinDays must be a number`);
      }

      if (s.action === 'reassignDoctor' || s.action === 'checkAvailability') {
        const p = s.params as Record<string, unknown>;
        const did = p.doctorId ?? p.newDoctorId;
        if (did && typeof did === 'string' && did !== '_patientDoctor') {
          if (!DOCTOR_CONTEXT.find(d => d.id === did))
            throw new Error(`Step ${i}: unknown doctorId "${did}"`);
        }
      }
    }
    return r as unknown as LLMRawPlan;
  }

  if (r.type === 'clarify') {
    if (typeof r.question !== 'string')
      throw new Error('"question" must be a string');
    if (!Array.isArray(r.options) || r.options.some(o => typeof o !== 'string'))
      throw new Error('"options" must be an array of strings');
    return r as unknown as LLMRawClarify;
  }

  if (r.type === 'unsupported') {
    if (typeof r.message !== 'string')
      throw new Error('"message" must be a string');
    return r as unknown as LLMRawUnsupported;
  }

  throw new Error(`Unknown type "${r.type}"`);
}

// ─────────────────────────────────────────────────────────────────────────────
// CONVERT validated raw → PlanResult  (unchanged)
// ─────────────────────────────────────────────────────────────────────────────
function rawToPlanResult(raw: LLMRaw, intent: string): PlanResult {
  if (raw.type === 'unsupported') {
    return { unrecognised: true, message: raw.message };
  }

  if (raw.type === 'clarify') {
    const result: ClarificationRequest = {
      needsClarification: true,
      question: raw.question,
      options: raw.options.map((label, i) => ({
        label,
        planKey: `llm-option-${i}`,   // resolved dynamically in IntentBar
      })),
    };
    return result;
  }

  // type === 'plan'
  const plan: Plan = {
    id: pid(),
    intent,
    steps: raw.steps.map(s => ({
      id: sid(),
      action: s.action,
      params: s.params,
      reason: s.reason,
      status: 'pending',
    })),
  };
  return plan;
}

// ─────────────────────────────────────────────────────────────────────────────
// GROQ REST CALL
// POST https://api.groq.com/openai/v1/chat/completions
// ─────────────────────────────────────────────────────────────────────────────
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'openai/gpt-oss-120b';

type GroqResponse = {
  choices?: Array<{
    message?: { content?: string };
  }>;
  error?: { message?: string };
};

async function callGroq(userText: string, extraContext?: string): Promise<LLMRaw> {
  const apiKey = (import.meta as unknown as { env: Record<string, string> }).env
    .VITE_GROQ_API_KEY;
  if (!apiKey) throw new Error('No VITE_GROQ_API_KEY set');

  const userContent = extraContext
    ? `${userText}\n\nAdditional context: ${extraContext}`
    : userText;

  const body = {
    model: GROQ_MODEL,
    temperature: 0,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user',   content: userContent },
    ],
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => {
    controller.abort();
    console.error('[Groq] Request aborted — exceeded 5 s timeout');
  }, 5000);

  let res: Response;
  try {
    res = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    const msg = `Groq API error ${res.status}: ${errText.slice(0, 300)}`;
    console.error('[Groq]', msg);
    throw new Error(msg);
  }

  const json = await res.json() as GroqResponse;

  if (json.error?.message) {
    console.error('[Groq] API-level error:', json.error.message);
    throw new Error(`Groq error: ${json.error.message}`);
  }

  const content = json?.choices?.[0]?.message?.content;
  if (!content) {
    console.error('[Groq] Empty content in response:', JSON.stringify(json).slice(0, 300));
    throw new Error('Empty response from Groq');
  }

  // Parse JSON content
  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    console.error('[Groq] Response is not valid JSON:', content.slice(0, 300));
    throw new Error(`Groq response is not valid JSON: ${content.slice(0, 200)}`);
  }

  // Validate structure
  try {
    return validateRaw(parsed);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error('[Groq] Validation failed:', msg, '| Raw:', JSON.stringify(parsed).slice(0, 300));
    throw new Error(`Validation failed: ${msg}`);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN EXPORTED FUNCTION
// ─────────────────────────────────────────────────────────────────────────────
export async function planIntentWithGemini(
  text: string,
  extraContext?: string,
): Promise<{ result: PlanResult; mode: PlannerMode }> {
  const apiKey = (import.meta as unknown as { env: Record<string, string> }).env
    .VITE_GROQ_API_KEY;

  // No key → instant offline fallback
  if (!apiKey) {
    _lastMode = 'offline';
    _lastFailReason = 'No VITE_GROQ_API_KEY in .env';
    console.warn('[Planner] Offline mode —', _lastFailReason);
    return { result: hardcodedPlanIntent(text), mode: 'offline' };
  }

  // ── First attempt ──────────────────────────────────────────────────────────
  let raw: LLMRaw;
  try {
    raw = await callGroq(text, extraContext);
  } catch (err1) {
    const errMsg = err1 instanceof Error ? err1.message : String(err1);
    console.error('[Planner] First attempt failed:', errMsg);

    // Network / timeout / no-key errors → skip retry, fall back immediately
    const skipRetry =
      errMsg.includes('abort') ||
      errMsg.includes('No VITE_GROQ_API_KEY') ||
      errMsg.toLowerCase().includes('network') ||
      errMsg.toLowerCase().includes('failed to fetch');

    if (!skipRetry) {
      // ── Retry once, appending the error so the model can self-correct ───────
      console.warn('[Planner] Retrying once with error context…');
      try {
        raw = await callGroq(
          text,
          `Your previous response failed validation with: "${errMsg}". Please fix and return valid JSON.`,
        );
      } catch (err2) {
        const retryMsg = err2 instanceof Error ? err2.message : String(err2);
        console.error('[Planner] Retry also failed:', retryMsg);
        _lastMode = 'offline';
        _lastFailReason = `Retry failed: ${retryMsg}`;
        return { result: hardcodedPlanIntent(text), mode: 'offline' };
      }
    } else {
      _lastMode = 'offline';
      _lastFailReason = errMsg;
      return { result: hardcodedPlanIntent(text), mode: 'offline' };
    }
  }

  _lastMode = 'ai';
  _lastFailReason = '';
  return { result: rawToPlanResult(raw, text), mode: 'ai' };
}
