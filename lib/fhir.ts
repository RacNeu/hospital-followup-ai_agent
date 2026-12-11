import type { Med, Patient } from "./types";

// Minimal shapes of the FHIR R4 resources we read.
type Coding = { code?: string; display?: string };
type FhirPatient = {
  id: string;
  name?: { given?: string[]; family?: string }[];
  birthDate?: string;
  deceasedDateTime?: string;
  deceasedBoolean?: boolean;
  communication?: { language?: { coding?: Coding[] } }[];
};
type FhirMedRequest = { medicationCodeableConcept?: { text?: string; coding?: Coding[] } };

export const FHIR_BASE = "https://r4.smarthealthit.org"; // public SMART Health IT sandbox, synthetic patients
const HEART_FAILURE = "http://snomed.info/sct|88805009"; // chronic congestive heart failure
const NOT_ORAL = /inject|syringe|patch|inhal|infusion|topical/i;
const DIURETIC = /furosemide|lasix|bumetanide|torsemide|hydrochlorothiazide|chlorthalidone|spironolactone|eplerenone/i;

/** FHIR Patient + active MedicationRequests + latest body weight → our Patient. null if unusable. */
export function toPatient(fp: FhirPatient, meds: FhirMedRequest[], weightKg: number | null, today: string): Patient | null {
  if (fp.deceasedDateTime || fp.deceasedBoolean || weightKg == null) return null;
  const n = fp.name?.[0];
  const birth = fp.birthDate ? new Date(fp.birthDate) : null;
  const now = new Date(today);
  const age = birth
    ? now.getFullYear() - birth.getFullYear() - (now < new Date(now.getFullYear(), birth.getMonth(), birth.getDate()) ? 1 : 0)
    : 0;
  const lang = fp.communication?.[0]?.language?.coding?.[0]?.code?.slice(0, 2).toLowerCase() ?? "en";
  const medList: Med[] = meds
    .map((m) => m.medicationCodeableConcept?.text ?? m.medicationCodeableConcept?.coding?.[0]?.display ?? "")
    .filter((name) => name && !NOT_ORAL.test(name))
    .slice(0, 8)
    .map((name) => ({ name, dose: "", schedule: "as prescribed", isDiuretic: DIURETIC.test(name) }));
  return {
    id: `fhir-${fp.id}`,
    name: [n?.given?.[0], n?.family].filter(Boolean).join(" ") || "Unknown patient",
    age,
    language: lang,
    dischargeDate: today,
    diagnosis: "Chronic congestive heart failure (from hospital record)",
    baselineWeightKg: Math.round(weightKg * 10) / 10,
    meds: medList,
    script: {},
    nextAppointment: "To be scheduled by the care team",
  };
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${FHIR_BASE}/${path}`, { headers: { Accept: "application/fhir+json" }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`FHIR ${res.status} for ${path.split("?")[0]}`);
  return res.json();
}

type Bundle<T> = { entry?: { resource: T & { resourceType: string } }[] };

/** Reads up to `count` living heart-failure patients from the FHIR server. */
export async function loadFhirPatients(count = 3, today = new Date().toISOString().slice(0, 10)): Promise<Patient[]> {
  const b = await get<Bundle<FhirPatient>>(`Condition?code=${encodeURIComponent(HEART_FAILURE)}&_count=40&_include=Condition:subject`);
  const candidates = (b.entry ?? []).map((e) => e.resource).filter((r) => r.resourceType === "Patient" && !r.deceasedDateTime && !r.deceasedBoolean);
  const out: Patient[] = [];
  for (const fp of candidates) {
    if (out.length >= count) break;
    const [meds, weights] = await Promise.all([
      get<Bundle<FhirMedRequest>>(`MedicationRequest?patient=${fp.id}&status=active&_count=30`),
      get<Bundle<{ valueQuantity?: { value?: number } }>>(`Observation?patient=${fp.id}&code=${encodeURIComponent("http://loinc.org|29463-7")}&_sort=-date&_count=1`),
    ]);
    const p = toPatient(fp, (meds.entry ?? []).map((e) => e.resource), weights.entry?.[0]?.resource.valueQuantity?.value ?? null, today);
    if (p) out.push(p);
  }
  return out;
}
