const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

const daysAhead = (n: number) => daysAgo(-n);

export type Doctor = { id: string; name: string; fullName: string; specialty: string; dept: string };

export type Patient = {
  id: string; mrn: string; name: string; age: number; gender: "M" | "F";
  condition: string; diagnosis: string; ward: string; hba1c?: number;
  dischargeDate: string; doctorId: string; phone: string;
  followUpStatus: "none" | "scheduled";
};

export type Slot = { id: string; doctorId: string; date: string; time: string; booked: boolean };

export const doctors: Doctor[] = [
  { id: "d1", name: "Dr. Rao",    fullName: "Dr. Srinivas Rao",    specialty: "Endocrinology",    dept: "Diabetes & Metabolism" },
  { id: "d2", name: "Dr. Mehta",  fullName: "Dr. Anita Mehta",     specialty: "Endocrinology",    dept: "Diabetes & Metabolism" },
  { id: "d3", name: "Dr. Iyer",   fullName: "Dr. Raghav Iyer",     specialty: "Cardiology",       dept: "Cardiac Care" },
  { id: "d4", name: "Dr. Khan",   fullName: "Dr. Salma Khan",      specialty: "General Medicine", dept: "Internal Medicine" },
  { id: "d5", name: "Dr. Nair",   fullName: "Dr. Arun Nair",       specialty: "Orthopedics",      dept: "Bone & Joint" },
  { id: "d6", name: "Dr. Sharma", fullName: "Dr. Neha Sharma",     specialty: "Pulmonology",      dept: "Respiratory Care" },
];

// [name, age, gender, condition, diagnosis, ward, hba1c, daysSinceDischarge, doctorId]
type Row = [string, number, "M" | "F", string, string, string, number | undefined, number, string];

const raw: Row[] = [
  // HERO GROUP: Diabetes, discharged in last 7 days (10) -> Dr. Rao has 5, Dr. Mehta 3, Dr. Khan 2
  ["Ravi Kumar",      54, "M", "Diabetes", "Type 2 Diabetes with Ketoacidosis",    "Ward B-12", 9.4,  2, "d1"],
  ["Anjali Reddy",    47, "F", "Diabetes", "Type 2 Diabetes, Uncontrolled",        "Ward B-07", 10.1, 3, "d1"],
  ["Suresh Babu",     61, "M", "Diabetes", "Diabetic Foot Ulcer",                  "Ward B-15", 8.8,  4, "d1"],
  ["Lakshmi Devi",    58, "F", "Diabetes", "Type 2 Diabetes with Neuropathy",      "Ward B-03", 9.0,  5, "d1"],
  ["Mohan Krishna",   66, "M", "Diabetes", "Type 2 Diabetes with Nephropathy",     "Ward B-09", 8.6,  6, "d1"],
  ["Fatima Begum",    52, "F", "Diabetes", "Gestational Diabetes Follow-up",       "Ward C-02", 7.9,  1, "d2"],
  ["Venkat Naidu",    49, "M", "Diabetes", "Type 2 Diabetes, Hypoglycemia Event",  "Ward B-11", 7.2,  3, "d2"],
  ["Padma Priya",     63, "F", "Diabetes", "Type 2 Diabetes with Retinopathy",     "Ward B-05", 8.9,  5, "d2"],
  ["Imran Shaik",     45, "M", "Diabetes", "Type 1 Diabetes, DKA",                 "Ward B-14", 11.2, 4, "d4"],
  ["Kavitha Rani",    57, "F", "Diabetes", "Type 2 Diabetes, Hyperglycemic Crisis","Ward B-01", 10.6, 6, "d4"],

  // DISTRACTORS: Diabetes, discharged earlier (4)
  ["Ramesh Chandra",  60, "M", "Diabetes", "Type 2 Diabetes",                      "Ward B-08", 8.1,  12, "d1"],
  ["Sunitha Pillai",  55, "F", "Diabetes", "Type 2 Diabetes with Hypertension",    "Ward B-06", 7.8,  15, "d2"],
  ["Prakash Raj",     68, "M", "Diabetes", "Diabetic Cellulitis",                  "Ward B-10", 8.4,  20, "d4"],
  ["Meena Kumari",    51, "F", "Diabetes", "Type 2 Diabetes",                      "Ward B-04", 7.5,  25, "d2"],

  // OTHER CONDITIONS, recent (14)
  ["Arjun Verma",     62, "M", "Hypertension", "Hypertensive Urgency",             "Ward A-05", undefined, 2, "d3"],
  ["Deepa Nair",      44, "F", "Hypertension", "Resistant Hypertension",           "Ward A-09", undefined, 4, "d3"],
  ["Sanjay Gupta",    70, "M", "Heart Failure", "Congestive Heart Failure",        "Ward A-01", undefined, 3, "d3"],
  ["Rekha Sharma",    59, "F", "Heart Failure", "Acute Decompensated HF",          "Ward A-02", undefined, 6, "d3"],
  ["Kiran Kumar",     35, "M", "Fracture", "Tibia Fracture, Post-op",              "Ward D-04", undefined, 1, "d5"],
  ["Pooja Singh",     29, "F", "Fracture", "Distal Radius Fracture",               "Ward D-08", undefined, 5, "d5"],
  ["Harish Goud",     48, "M", "Knee Replacement", "Total Knee Arthroplasty",      "Ward D-02", undefined, 3, "d5"],
  ["Nisha Patel",     41, "F", "Asthma", "Acute Asthma Exacerbation",              "Ward E-03", undefined, 2, "d6"],
  ["Rahul Das",       38, "M", "Asthma", "Severe Persistent Asthma",               "Ward E-06", undefined, 6, "d6"],
  ["Geeta Joshi",     64, "F", "COPD", "COPD Exacerbation",                        "Ward E-01", undefined, 4, "d6"],
  ["Vikram Singh",    53, "M", "Pneumonia", "Community-acquired Pneumonia",        "Ward E-09", undefined, 5, "d6"],
  ["Swathi Reddy",    33, "F", "Typhoid", "Enteric Fever",                         "Ward F-02", undefined, 2, "d4"],
  ["Ali Hassan",      46, "M", "Dengue", "Dengue with Thrombocytopenia",           "Ward F-05", undefined, 3, "d4"],
  ["Bhavana Menon",   27, "F", "Dengue", "Dengue Fever",                           "Ward F-07", undefined, 6, "d4"],

  // OTHER CONDITIONS, older (12)
  ["Nagarjuna K",     67, "M", "Hypertension", "Hypertension with CKD",            "Ward A-07", undefined, 14, "d3"],
  ["Sita Mahalakshmi",72, "F", "Heart Failure", "Chronic Heart Failure",           "Ward A-03", undefined, 18, "d3"],
  ["Tarun Mehra",     31, "M", "Fracture", "Femur Fracture, Post-op",              "Ward D-06", undefined, 10, "d5"],
  ["Usha Rani",       56, "F", "Knee Replacement", "Revision Knee Arthroplasty",   "Ward D-01", undefined, 22, "d5"],
  ["Yash Agarwal",    24, "M", "Asthma", "Exercise-induced Asthma",                "Ward E-04", undefined,  9, "d6"],
  ["Zoya Khan",       39, "F", "Pneumonia", "Bacterial Pneumonia",                 "Ward E-07", undefined, 11, "d6"],
  ["Balaji S",        50, "M", "Hypertension", "Essential Hypertension",           "Ward A-06", undefined, 30, "d3"],
  ["Chaitanya P",     43, "M", "Typhoid", "Enteric Fever",                         "Ward F-01", undefined, 13, "d4"],
  ["Dinesh Kumar",    65, "M", "COPD", "COPD with Cor Pulmonale",                  "Ward E-02", undefined, 16, "d6"],
  ["Esha Gupta",      36, "F", "Dengue", "Dengue Hemorrhagic Fever",               "Ward F-04", undefined, 19, "d4"],
  ["Farhan Ali",      58, "M", "Hypertension", "Hypertensive Heart Disease",       "Ward A-08", undefined,  8, "d3"],
  ["Gayatri Devi",    69, "F", "Heart Failure", "HF with Atrial Fibrillation",     "Ward A-04", undefined,  9, "d3"],
];

const prefixes = ["98", "99", "90", "91", "70", "63"];

export const patients: Patient[] = raw.map(
  ([name, age, gender, condition, diagnosis, ward, hba1c, ago, doctorId], i) => ({
    id: `P${String(i + 1).padStart(3, "0")}`,
    mrn: `MRN-2026-${String(10450 + i * 7)}`,
    name, age, gender, condition, diagnosis, ward, hba1c,
    dischargeDate: daysAgo(ago),
    doctorId,
    phone: `+91 ${prefixes[i % 6]}${String(10000000 + ((i * 7919123) % 90000000))}`,
    followUpStatus: "none" as const,
  })
);

// Slots: next 5 days x 4 times per doctor
const times = ["10:00", "11:00", "14:00", "15:00"];

export const slots: Slot[] = doctors.flatMap((doc) =>
  Array.from({ length: 5 }, (_, day) =>
    times.map((time) => ({
      id: `${doc.id}-${day}-${time}`,
      doctorId: doc.id,
      date: daysAhead(day + 1),
      time,
      booked: false,
    }))
  ).flat()
);

// Dr. Rao: everything booked except the LAST 2 slots (so he looks genuinely busy)
const raoSlots = slots.filter((s) => s.doctorId === "d1");
raoSlots.slice(0, raoSlots.length - 2).forEach((s) => (s.booked = true));

// Other doctors: ~30% booked at a fixed pattern so calendars look lived-in (not Dr. Mehta's early days)
slots.forEach((s, i) => {
  if (s.doctorId !== "d1" && s.doctorId !== "d2" && i % 3 === 0) s.booked = true;
});

export type Appointment = {
  id: string;
  patientId: string;
  doctorId: string;
  date: string;
  time: string;
  reason: string;
  status: "scheduled" | "completed" | "cancelled";
  source: "Manual" | "AI";
  bookedAt: string;    // ISO timestamp
};

export type Notification = {
  id: string;
  patientId: string;
  doctorId: string;
  message: string;
  sentAt: string;
  channel: "SMS" | "Email" | "Portal";
  source: "Manual" | "AI";
  batchId: string;
};

export const appointments: Appointment[] = [];
export const notifications: Notification[] = [];
