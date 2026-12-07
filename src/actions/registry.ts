import { useStore } from '../store/useStore';
import type { Role, ChangeRecord } from '../store/useStore';
import type { Appointment, Notification } from '../data/seed';

// ─── Shared state accessor (singleton pattern for actions) ───────────────────
// Actions call useStore.getState() directly — they run outside React components.
const S = () => useStore.getState();

// ─── Types ───────────────────────────────────────────────────────────────────
export type ActionParams = Record<string, unknown>;

export type ExecuteResult =
  | { ok: true; changes: ChangeRecord[]; output?: unknown }
  | { ok: false; error: string; changes: ChangeRecord[] };

export type Action = {
  name: string;
  description: string;
  requiredRoles: Role[];
  validate: (params: ActionParams) => string | null; // null = valid, string = error message
  execute: (params: ActionParams) => ExecuteResult;
  verify: (params: ActionParams, changesBefore: ChangeRecord[]) => boolean;
  undo: (changes: ChangeRecord[]) => void;
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
let _apptCounter = 1000;
let _notifCounter = 5000;

function newApptId() { return `APT-${String(++_apptCounter)}`; }
function newNotifId() { return `NTF-${String(++_notifCounter)}`; }

function firstFreeSlot(doctorId: string) {
  return S().slots.find((sl) => sl.doctorId === doctorId && !sl.booked) ?? null;
}

// ─── 1. openPage ─────────────────────────────────────────────────────────────
const openPage: Action = {
  name: 'openPage',
  description: 'Navigate to a page',
  requiredRoles: ['Doctor', 'Nurse', 'Intern'],

  validate(params) {
    const valid = ['Patients','Doctors','Appointments','Notifications','Audit Log'];
    if (!params.page || !valid.includes(params.page as string))
      return `page must be one of: ${valid.join(', ')}`;
    return null;
  },

  execute(params) {
    S().setPage(params.page as import('../store/useStore').Page);
    return { ok: true, changes: [] };
  },

  verify(params) {
    return S().currentPage === params.page;
  },

  undo(_changes) {
    // navigation undo is a no-op — not meaningful to reverse
  },
};

// ─── 2. filterPatients ───────────────────────────────────────────────────────
const filterPatients: Action = {
  name: 'filterPatients',
  description: 'Apply patient filters',
  requiredRoles: ['Doctor', 'Nurse', 'Intern'],

  validate(_params) { return null; },

  execute(params) {
    const { condition, dischargeWithinDays, doctorId, search } = params as {
      condition?: string;
      dischargeWithinDays?: number | null;
      doctorId?: string;
      search?: string;
    };
    S().setFilters({
      ...(condition !== undefined ? { condition } : {}),
      ...(dischargeWithinDays !== undefined ? { dischargeWithinDays } : {}),
      ...(doctorId !== undefined ? { doctorId } : {}),
      ...(search !== undefined ? { search } : {}),
    });
    return { ok: true, changes: [] };
  },

  verify(_params) {
    // filters are inherently verified by the UI rendering
    return true;
  },

  undo(_changes) {
    S().clearFilters();
  },
};

// ─── 3. selectPatients ───────────────────────────────────────────────────────
const selectPatients: Action = {
  name: 'selectPatients',
  description: 'Select patients by IDs or select all filtered',
  requiredRoles: ['Doctor', 'Nurse', 'Intern'],

  validate(params) {
    if (params.mode !== 'allFiltered' && params.mode !== 'ids')
      return 'mode must be "allFiltered" or "ids"';
    if (params.mode === 'ids' && !Array.isArray(params.ids))
      return 'ids must be an array when mode is "ids"';
    return null;
  },

  execute(params) {
    if (params.mode === 'allFiltered') {
      const ids = S().getFilteredPatients().map((p) => p.id);
      S()._setSelectedIds(new Set(ids));
    } else {
      S()._setSelectedIds(new Set(params.ids as string[]));
    }
    return { ok: true, changes: [] };
  },

  verify(params) {
    const { selectedPatientIds } = S();
    if (params.mode === 'allFiltered') {
      const filtered = S().getFilteredPatients();
      return filtered.every((p) => selectedPatientIds.has(p.id));
    }
    return (params.ids as string[]).every((id) => selectedPatientIds.has(id));
  },

  undo(_changes) {
    S().clearSelection();
  },
};

// ─── 4. checkAvailability ────────────────────────────────────────────────────
const checkAvailability: Action = {
  name: 'checkAvailability',
  description: 'Check free slot count for a doctor',
  requiredRoles: ['Doctor', 'Nurse', 'Intern'],

  validate(params) {
    if (!params.doctorId) return 'doctorId is required';
    if (typeof params.count !== 'number') return 'count must be a number';
    return null;
  },

  execute(params) {
    const freeSlots = S().slots.filter(
      (sl) => sl.doctorId === params.doctorId && !sl.booked,
    );
    const enough = freeSlots.length >= (params.count as number);
    return {
      ok: true,
      changes: [],
      output: { freeCount: freeSlots.length, enough, doctorId: params.doctorId },
    };
  },

  verify(_params) { return true; },
  undo(_changes) { /* read-only */ },
};

// ─── 5. bookAppointment ──────────────────────────────────────────────────────
const bookAppointment: Action = {
  name: 'bookAppointment',
  description: 'Book first available slot for a patient with a doctor',
  requiredRoles: ['Doctor', 'Nurse'],

  validate(params) {
    if (!params.patientId) return 'patientId is required';
    if (!params.doctorId)  return 'doctorId is required';
    return null;
  },

  execute(params) {
    const { patientId, doctorId } = params as { patientId: string; doctorId: string; slotId?: string };
    const changes: ChangeRecord[] = [];

    // Find the patient
    const patient = S().patients.find((p) => p.id === patientId);
    if (!patient) return { ok: false, error: `Patient ${patientId} not found.`, changes };

    // Use the specified slotId if provided (manual booking), otherwise first free slot (AI)
    const requestedSlotId = params.slotId as string | undefined;
    let slot = requestedSlotId
      ? S().slots.find(sl => sl.id === requestedSlotId && sl.doctorId === doctorId && !sl.booked) ?? null
      : firstFreeSlot(doctorId);

    // If the requested slot was already booked or not found, fall back to first free
    if (!slot && requestedSlotId) slot = firstFreeSlot(doctorId);

    if (!slot) {
      const docName = S().doctors.find((d) => d.id === doctorId)?.name ?? doctorId;
      return {
        ok: false,
        error: `${docName} has no free slots. Cannot book appointment for ${patient.name}.`,
        changes,
      };
    }

    // Book the slot
    S()._markSlotBooked(slot.id, true);
    changes.push({ type: 'slotBooked', slotId: slot.id, patientId });

    // Create appointment
    const appt: Appointment = {
      id: newApptId(),
      patientId,
      doctorId,
      date: slot.date,
      time: slot.time,
      reason: 'Follow-up appointment',
      status: 'scheduled',
      source: (params.source as 'Manual' | 'AI') ?? 'AI',
      bookedAt: new Date().toISOString(),
    };
    S()._addAppointment(appt);
    changes.push({ type: 'appointmentCreated', appointmentId: appt.id });

    // Set follow-up status
    const prevStatus = patient.followUpStatus;
    S()._setFollowUpStatus(patientId, 'scheduled');
    changes.push({ type: 'followUpSet', patientId, prev: prevStatus });

    return { ok: true, changes };
  },

  verify(params, _changes) {
    const { patientId } = params as { patientId: string };
    const patient = S().patients.find((p) => p.id === patientId);
    return patient?.followUpStatus === 'scheduled';
  },

  undo(changes) {
    for (const c of [...changes].reverse()) {
      if (c.type === 'slotBooked')         S()._markSlotBooked(c.slotId, false);
      if (c.type === 'appointmentCreated') S()._removeAppointment(c.appointmentId);
      if (c.type === 'followUpSet')        S()._setFollowUpStatus(c.patientId, c.prev);
    }
  },
};

// ─── 6. reassignDoctor ───────────────────────────────────────────────────────
const reassignDoctor: Action = {
  name: 'reassignDoctor',
  description: 'Reassign patients to a different doctor',
  requiredRoles: ['Doctor'],

  validate(params) {
    if (!Array.isArray(params.patientIds) || params.patientIds.length === 0)
      return 'patientIds must be a non-empty array';
    if (!params.newDoctorId) return 'newDoctorId is required';
    const doctor = S().doctors.find((d) => d.id === params.newDoctorId);
    if (!doctor) return `Doctor ${params.newDoctorId} not found`;
    return null;
  },

  execute(params) {
    const { patientIds, newDoctorId } = params as {
      patientIds: string[];
      newDoctorId: string;
    };
    const changes: ChangeRecord[] = [];

    for (const patientId of patientIds) {
      const patient = S().patients.find((p) => p.id === patientId);
      if (!patient) continue;
      changes.push({ type: 'doctorReassigned', patientId, prevDoctorId: patient.doctorId });
      S()._setPatientDoctor(patientId, newDoctorId);
    }

    return { ok: true, changes };
  },

  verify(params, _changes) {
    const { patientIds, newDoctorId } = params as { patientIds: string[]; newDoctorId: string };
    return patientIds.every(
      (id) => S().patients.find((p) => p.id === id)?.doctorId === newDoctorId,
    );
  },

  undo(changes) {
    for (const c of changes) {
      if (c.type === 'doctorReassigned')
        S()._setPatientDoctor(c.patientId, c.prevDoctorId);
    }
  },
};

// ─── 7. sendNotification ─────────────────────────────────────────────────────
const sendNotification: Action = {
  name: 'sendNotification',
  description: 'Send a notification to a patient or doctor',
  requiredRoles: ['Doctor', 'Nurse'],

  validate(params) {
    if (!params.patientId && !params.doctorId)
      return 'Either patientId or doctorId is required';
    if (!params.message) return 'message is required';
    return null;
  },

  execute(params) {
    const changes: ChangeRecord[] = [];
    const { patientId, doctorId, message } = params as {
      patientId?: string;
      doctorId?: string;
      message: string;
    };

    // Idea 11: build a smarter personalized message if doctorId is set
    let finalMessage = message;
    if (doctorId && !patientId) {
      const store = S();
      const doc = store.doctors.find(d => d.id === doctorId);
      const docPatients = store.patients.filter(p => p.doctorId === doctorId && p.followUpStatus === 'scheduled');
      if (docPatients.length > 0 && doc) {
        const nextAppt = store.appointments
          .filter(a => a.doctorId === doctorId && a.status === 'scheduled')
          .sort((a, b) => a.date.localeCompare(b.date))[0];
        const names = docPatients.slice(0, 3).map(p => p.name).join(', ');
        const extra = docPatients.length > 3 ? ` and ${docPatients.length - 3} more` : '';
        finalMessage = `${doc.name}, follow-up appointments have been scheduled for ${names}${extra}.${nextAppt ? ` First slot: ${nextAppt.date} at ${nextAppt.time}.` : ''} Please review your calendar.`;
      }
    }

    const notif: Notification = {
      id: newNotifId(),
      patientId: patientId ?? '',
      doctorId:  doctorId  ?? '',
      message: finalMessage,
      sentAt: new Date().toISOString(),
      channel: 'Portal',
      source: (params.source as 'Manual' | 'AI') ?? 'AI',
      batchId: (params.batchId as string) ?? '',
    };

    S()._addNotification(notif);
    changes.push({ type: 'notificationSent', notificationId: notif.id });

    return { ok: true, changes };
  },

  verify(_params, changes) {
    const c = changes.find((x) => x.type === 'notificationSent');
    if (!c || c.type !== 'notificationSent') return false;
    return S().notifications.some((n) => n.id === c.notificationId);
  },

  undo(changes) {
    for (const c of changes) {
      if (c.type === 'notificationSent')
        S()._removeNotification(c.notificationId);
    }
  },
};

// ─── 8b. cancelAppointment ───────────────────────────────────────────────────
const cancelAppointment: Action = {
  name: 'cancelAppointment',
  description: 'Cancel a scheduled appointment, freeing the slot',
  requiredRoles: ['Doctor', 'Nurse'],

  validate(params) {
    if (!params.appointmentId) return 'appointmentId is required';
    return null;
  },

  execute(params) {
    const { appointmentId } = params as { appointmentId: string };
    const changes: ChangeRecord[] = [];
    const store = S();

    const appt = store.appointments.find(a => a.id === appointmentId);
    if (!appt) return { ok: false, error: `Appointment ${appointmentId} not found.`, changes };
    if (appt.status === 'cancelled') return { ok: false, error: 'Appointment is already cancelled.', changes };

    // Free the slot — find it by doctorId + date + time
    const slot = store.slots.find(sl =>
      sl.doctorId === appt.doctorId && sl.date === appt.date && sl.time === appt.time
    );
    if (slot) {
      S()._markSlotBooked(slot.id, false);
      changes.push({ type: 'slotBooked', slotId: slot.id, patientId: appt.patientId });
    }

    // Update appointment status
    S()._updateAppointmentStatus(appointmentId, 'cancelled');
    changes.push({ type: 'appointmentCreated', appointmentId }); // reused for undo tracking

    // Reset patient follow-up status
    const patient = store.patients.find(p => p.id === appt.patientId);
    if (patient) {
      changes.push({ type: 'followUpSet', patientId: appt.patientId, prev: patient.followUpStatus });
      S()._setFollowUpStatus(appt.patientId, 'none');
    }

    return { ok: true, changes };
  },

  verify(params, _changes) {
    const { appointmentId } = params as { appointmentId: string };
    const appt = S().appointments.find(a => a.id === appointmentId);
    return appt?.status === 'cancelled';
  },

  undo(changes) {
    // Reverse: restore appointment to scheduled, rebook slot, restore follow-up status
    for (const c of [...changes].reverse()) {
      if (c.type === 'slotBooked')        S()._markSlotBooked(c.slotId, true);
      if (c.type === 'appointmentCreated') S()._updateAppointmentStatus(c.appointmentId, 'scheduled');
      if (c.type === 'followUpSet')       S()._setFollowUpStatus(c.patientId, c.prev);
    }
  },
};

// ─── 8. undoBatch ────────────────────────────────────────────────────────────
const undoBatch: Action = {
  name: 'undoBatch',
  description: 'Undo all actions in a batch',
  requiredRoles: ['Doctor', 'Nurse'],

  validate(params) {
    if (!params.batchId) return 'batchId is required';
    return null;
  },

  execute(params) {
    const { batchId } = params as { batchId: string };
    const entries = S().auditLog.filter(
      (e) => e.batchId === batchId && e.result === 'success',
    );

    if (entries.length === 0)
      return { ok: false, error: `No successful actions found for batch ${batchId}`, changes: [] };

    // Undo in reverse order
    for (const entry of [...entries].reverse()) {
      const action = REGISTRY[entry.action];
      if (action) action.undo(entry.changes);
    }

    return { ok: true, changes: [] };
  },

  verify(_params) { return true; },
  undo(_changes) { /* undo of undo is not supported */ },
};

// ─── Registry map ────────────────────────────────────────────────────────────
export const REGISTRY: Record<string, Action> = {
  openPage,
  filterPatients,
  selectPatients,
  checkAvailability,
  bookAppointment,
  cancelAppointment,
  reassignDoctor,
  sendNotification,
  undoBatch,
};
