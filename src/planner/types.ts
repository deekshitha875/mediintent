import type { ActionParams } from '../actions/registry';

/** A single step in a plan */
export type PlanStep = {
  id: string;
  action: string;
  params: ActionParams;
  reason: string;
  status: 'pending' | 'running' | 'success' | 'failed' | 'blocked' | 'skipped';
  error?: string;
  verified?: boolean;
  verifiedMsg?: string;   // human-readable "Verified: X" line
  output?: unknown;
};

/** A complete plan ready to execute */
export type Plan = {
  id: string;
  intent: string;
  steps: PlanStep[];
};

/** A clarification request returned when intent is ambiguous */
export type ClarificationRequest = {
  needsClarification: true;
  question: string;
  options: Array<{ label: string; planKey: string }>;
};

/** A recognition failure */
export type UnrecognisedIntent = {
  unrecognised: true;
  message: string;
};

export type PlanResult = Plan | ClarificationRequest | UnrecognisedIntent;

export function isPlan(r: PlanResult): r is Plan {
  return !('needsClarification' in r) && !('unrecognised' in r);
}
export function isClarification(r: PlanResult): r is ClarificationRequest {
  return 'needsClarification' in r;
}
export function isUnrecognised(r: PlanResult): r is UnrecognisedIntent {
  return 'unrecognised' in r;
}
