export type Answers = {
  weightKg: number | null;
  breathlessLyingDown: boolean | null;
  breathlessAtRest: boolean | null;
  ankleSwelling: "none" | "same" | "worse" | null;
  chestPain: boolean | null;
  fainted: boolean | null;
  dizziness: boolean | null;
  missedMeds: string[];
  medQuestion: string | null;
  otherConcerns: string | null;
};

export type Med = { name: string; dose: string; schedule: string; isDiuretic: boolean };

export type Patient = {
  id: string;
  name: string;
  age: number;
  language: string; // BCP-47-ish code: en, es, tl
  dischargeDate: string;
  diagnosis: string;
  baselineWeightKg: number;
  meds: Med[];
  script: Record<number, string>; // scripted patient reply per day (demo)
  nextAppointment: string;
  phone?: string;
  history?: string[]; // earlier conditions, for the record page
};

export type Risk = { level: "green" | "amber" | "red"; emergency: boolean; reasons: string[] };

export type ChatMsg = { from: "agent" | "patient" | "nurse" | "system"; text: string; day: number; at?: number; voice?: boolean; daily?: boolean; lang?: string };

export type CheckIn = {
  patientId: string;
  day: number;
  patientText?: string; // what the patient actually wrote or said
  answers: Answers;
  risk: Risk;
  draftReply: string;
  nurseSummary: string;
  labelSources: { drug: string; url: string }[];
  status: "pending" | "approved" | "escalated";
};
