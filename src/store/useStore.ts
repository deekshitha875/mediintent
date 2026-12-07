import { create } from 'zustand';
import {
  patients as seedPatients,
  doctors as seedDoctors,
  slots as seedSlots,
  appointments as seedAppointments,
  notifications as seedNotifications,
  type Patient,
  type Doctor,
  type Slot,
  type Appointment,
  type Notification,
} from '../data/seed';

export type Role = 'Doctor' | 'Nurse' | 'Intern';
export type Page = 'Patients' | 'Doctors' | 'Appointments' | 'Notifications' | 'Audit Log';

export type Filters = {
  condition: string;
  dischargeWithinDays: number | null;
  doctorId: string;
  search: string;
};

export type AuditEntry = {
  id: string;
  timestamp: string;
  user: string;
  role: Role;
  action: string;
  params: Record<string, unknown>;
  result: 'success' | 'blocked' | 'failed';
  reason: string;
  batchId: string;
  source: 'Manual' | 'AI';
  /** change records needed for undo */
  changes: ChangeRecord[];
};

/** A single reversible change that happened during one action execution */
export type ChangeRecord =
  | { type: 'slotBooked';          slotId: string; patientId: string }
  | { type: 'appointmentCreated';  appointmentId: string }
  | { type: 'followUpSet';         patientId: string; prev: Patient['followUpStatus'] }
  | { type: 'doctorReassigned';    patientId: string; prevDoctorId: string }
  | { type: 'notificationSent';    notificationId: string };

type Store = {
  // Data
  patients: Patient[];
  doctors: Doctor[];
  slots: Slot[];
  appointments: Appointment[];
  notifications: Notification[];
  auditLog: AuditEntry[];

  // UI state
  filters: Filters;
  selectedPatientIds: Set<string>;
  currentPage: Page;
  currentRole: Role;

  // Derived
  getFilteredPatients: () => Patient[];

  // Phase-1 actions
  setFilters: (partial: Partial<Filters>) => void;
  clearFilters: () => void;
  toggleSelectPatient: (id: string) => void;
  selectAllFiltered: () => void;
  clearSelection: () => void;
  setPage: (page: Page) => void;
  setRole: (role: Role) => void;
  resetDemo: () => void;

  // Phase-2 mutations (called by action execute/undo only)
  _setSelectedIds: (ids: Set<string>) => void;
  _markSlotBooked: (slotId: string, booked: boolean) => void;
  _addAppointment: (appt: Appointment) => void;
  _removeAppointment: (apptId: string) => void;
  _setFollowUpStatus: (patientId: string, status: Patient['followUpStatus']) => void;
  _setPatientDoctor: (patientId: string, doctorId: string) => void;
  _addNotification: (n: Notification) => void;
  _removeNotification: (nId: string) => void;
  _addAuditEntry: (entry: AuditEntry) => void;
  _updateAppointmentStatus: (apptId: string, status: Appointment['status']) => void;
  savedClicks: number;
  _addSavedClicks: (n: number) => void;
};

const DEFAULT_FILTERS: Filters = {
  condition: '',
  dischargeWithinDays: null,
  doctorId: '',
  search: '',
};

function deepClone<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

export const useStore = create<Store>((set, get) => ({
  patients: deepClone(seedPatients),
  doctors: deepClone(seedDoctors),
  slots: deepClone(seedSlots),
  appointments: deepClone(seedAppointments),
  notifications: deepClone(seedNotifications),
  auditLog: [],

  filters: { ...DEFAULT_FILTERS },
  selectedPatientIds: new Set<string>(),
  currentPage: 'Patients',
  currentRole: 'Doctor',

  // ── Derived ──────────────────────────────────────────────────
  getFilteredPatients: () => {
    const { patients, filters } = get();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return patients.filter((p) => {
      if (filters.condition && p.condition !== filters.condition) return false;

      if (filters.dischargeWithinDays !== null) {
        const dischargeDate = new Date(p.dischargeDate);
        dischargeDate.setHours(0, 0, 0, 0);
        const diffDays = Math.floor(
          (today.getTime() - dischargeDate.getTime()) / 86_400_000,
        );
        if (diffDays > filters.dischargeWithinDays) return false;
      }

      if (filters.doctorId && p.doctorId !== filters.doctorId) return false;

      if (filters.search) {
        const q = filters.search.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.mrn.toLowerCase().includes(q) &&
          !p.diagnosis.toLowerCase().includes(q) &&
          !p.ward.toLowerCase().includes(q)
        )
          return false;
      }

      return true;
    });
  },

  // ── Phase-1 actions ──────────────────────────────────────────
  setFilters: (partial) =>
    set((s) => ({ filters: { ...s.filters, ...partial }, selectedPatientIds: new Set() })),

  clearFilters: () =>
    set({ filters: { ...DEFAULT_FILTERS }, selectedPatientIds: new Set() }),

  toggleSelectPatient: (id) =>
    set((s) => {
      const next = new Set(s.selectedPatientIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedPatientIds: next };
    }),

  selectAllFiltered: () =>
    set((s) => {
      const filtered = s.getFilteredPatients();
      const allIds = filtered.map((p) => p.id);
      const allSelected = allIds.every((id) => s.selectedPatientIds.has(id));
      return { selectedPatientIds: allSelected ? new Set() : new Set(allIds) };
    }),

  clearSelection: () => set({ selectedPatientIds: new Set() }),
  setPage: (page) => set({ currentPage: page }),
  setRole: (role) => set({ currentRole: role }),

  resetDemo: () =>
    set({
      patients: deepClone(seedPatients),
      doctors: deepClone(seedDoctors),
      slots: deepClone(seedSlots),
      appointments: deepClone(seedAppointments),
      notifications: deepClone(seedNotifications),
      auditLog: [],
      filters: { ...DEFAULT_FILTERS },
      selectedPatientIds: new Set(),
      currentPage: 'Patients',
      currentRole: 'Doctor',
      savedClicks: 0,
    }),

  savedClicks: 0,

  _setSelectedIds: (ids) => set({ selectedPatientIds: ids }),

  _markSlotBooked: (slotId, booked) =>
    set((s) => ({
      slots: s.slots.map((sl) => (sl.id === slotId ? { ...sl, booked } : sl)),
    })),

  _addAppointment: (appt) =>
    set((s) => ({ appointments: [...s.appointments, appt] })),

  _removeAppointment: (apptId) =>
    set((s) => ({ appointments: s.appointments.filter((a) => a.id !== apptId) })),

  _setFollowUpStatus: (patientId, status) =>
    set((s) => ({
      patients: s.patients.map((p) =>
        p.id === patientId ? { ...p, followUpStatus: status } : p,
      ),
    })),

  _setPatientDoctor: (patientId, doctorId) =>
    set((s) => ({
      patients: s.patients.map((p) =>
        p.id === patientId ? { ...p, doctorId } : p,
      ),
    })),

  _addNotification: (n) =>
    set((s) => ({ notifications: [...s.notifications, n] })),

  _removeNotification: (nId) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== nId) })),

  _addAuditEntry: (entry) =>
    set((s) => ({ auditLog: [entry, ...s.auditLog] })),

  _updateAppointmentStatus: (apptId, status) =>
    set((s) => ({
      appointments: s.appointments.map((a) =>
        a.id === apptId ? { ...a, status } : a,
      ),
    })),

  _addSavedClicks: (n) => set((s) => ({ savedClicks: s.savedClicks + n })),
}));
