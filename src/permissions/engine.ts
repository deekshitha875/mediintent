import type { Role } from '../store/useStore';

/** Actions each role is allowed to execute */
const ROLE_PERMISSIONS: Record<Role, Set<string>> = {
  Doctor: new Set([
    'openPage',
    'filterPatients',
    'selectPatients',
    'checkAvailability',
    'bookAppointment',
    'reassignDoctor',
    'sendNotification',
    'undoBatch',
  ]),
  Nurse: new Set([
    'openPage',
    'filterPatients',
    'selectPatients',
    'checkAvailability',
    'bookAppointment',
    'sendNotification',
    'undoBatch',
  ]),
  Intern: new Set([
    'openPage',
    'filterPatients',
    'selectPatients',
    'checkAvailability',
  ]),
};

export type PermissionResult = { allowed: true } | { allowed: false; reason: string };

export function checkPermission(actionName: string, role: Role): PermissionResult {
  if (ROLE_PERMISSIONS[role].has(actionName)) {
    return { allowed: true };
  }

  // Build a human-readable reason
  const allowedIn = (Object.entries(ROLE_PERMISSIONS) as [Role, Set<string>][])
    .filter(([, perms]) => perms.has(actionName))
    .map(([r]) => r);

  const requires =
    allowedIn.length > 0 ? allowedIn.join(' or ') : 'no role (action disabled)';

  return {
    allowed: false,
    reason: `Blocked: ${role} role lacks permission for "${actionName}". Requires ${requires}.`,
  };
}
