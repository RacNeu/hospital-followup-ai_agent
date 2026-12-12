"use client";
import { useState } from "react";
import Link from "next/link";
import { addPatients, dayOf, NURSE, parseMeds, sameDay, uid, type RowState } from "@/lib/care";
import { LANGUAGE_NAMES } from "@/lib/seed";
import { importFhir, update } from "@/lib/store";
import { HelloButton } from "./Hello";
import { Avatar, Empty, field, recordNo, Sheet, signed, stamp, stateLabel, Tag, useWard } from "./ui";

const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const SORTS = { alert: "Latest alert", urgency: "Most urgent", name: "Name", discharge: "Newest discharge" } as const;

export function Directory() {
  const { care, now, rows, open } = useWard();
  const [q, setQ] = useState("");
  const [state, setState] = useState<RowState | "all">("all");
  const [since, setSince] = useState("all");
  const [sort, setSort] = useState<keyof typeof SORTS>("urgency");
  const [adding, setAdding] = useState(false);
  const [importing, setImporting] = useState(false);
  const imported = care.patients.some((p) => p.id.startsWith("fhir-"));

  const shown = rows.filter(
    (r) => plain(`${r.patient.name} ${recordNo(care, r.patient)}`).includes(plain(q.trim())) && (state === "all" || r.state === state) && (since === "all" || dayOf(r.patient, now) <= Number(since)),
  );
  if (sort === "name") shown.sort((a, b) => a.patient.name.localeCompare(b.patient.name));
  if (sort === "discharge") shown.sort((a, b) => b.patient.dischargeDate.localeCompare(a.patient.dischargeDate));
  if (sort === "alert") shown.sort((a, b) => (b.open[0]?.at ?? 0) - (a.open[0]?.at ?? 0));

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.025em]">Patients</h1>
          <p className="mt-1 text-dim">{rows.length} patients in your care, all at home after heart failure.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            disabled={importing || imported}
            onClick={async () => {
              setImporting(true);
              await importFhir();
              setImporting(false);
            }}
            className="btn btn-sm btn-line"
          >
            {importing ? "Reading records…" : imported ? "Records imported" : "Import from hospital records"}
          </button>
          <HelloButton />
          <button onClick={() => setAdding(true)} className="btn btn-sm">Add a patient</button>
        </div>
      </div>
      <section aria-label="Patient list" className="rounded-2xl bg-white p-5 ring-1 ring-line">
        <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_190px_190px_190px]">
          <L label="Name or ID"><input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={field} /></L>
          <L label="Status">
            <select value={state} onChange={(e) => setState(e.target.value as RowState | "all")} className={field}>
              <option value="all">All</option>
              {(["urgent", "review", "booked", "waiting", "settled", "stable"] as const).map((s) => <option key={s} value={s}>{stateLabel(s)}</option>)}
            </select>
          </L>
          <L label="Discharged">
            <select value={since} onChange={(e) => setSince(e.target.value)} className={field}>
              <option value="all">Any time</option><option value="3">Last 3 days</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option>
            </select>
          </L>
          <L label="Sort by">
            <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} className={field}>
              {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </L>
        </div>
        {shown.length === 0 ? <Empty>No patient matches. Try a shorter name or fewer filters.</Empty> : (
          <div className="relative -mx-5 overflow-x-auto px-5" tabIndex={0} role="group" aria-label="Patients table">
            <table className="w-full min-w-[860px] text-left">
              <thead className="text-[15px] text-dim">
                <tr>{["Patient", "Last check-in", "Weight", "Discharged", "Nurse", "Status", "Action"].map((h) => <th key={h} scope="col" className="border-b border-line py-2 pr-4 font-semibold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {shown.map((r) => {
                  const p = r.patient;
                  const last = care.items.filter((i) => i.checkIn.patientId === p.id && (i.via === "form" || i.via === "message")).at(-1);
                  return (
                    <tr key={p.id} className="border-b border-line last:border-0">
                      <td className="py-3 pr-4"><div className="flex items-center gap-3"><Avatar name={p.name} /><div><Link href={`/nurse/patients/${p.id}`} className="font-bold hover:underline">{p.name}</Link><p className="text-sm text-dim">{recordNo(care, p)}, {p.age}, {LANGUAGE_NAMES[p.language] ?? p.language}</p></div></div></td>
                      <td className="pr-4">{last ? stamp(last.at, now) : "None yet"}</td>
                      <td className="pr-4 tabular-nums"><b>{r.kg.toFixed(1)}</b> kg <span className="text-dim">({signed(r.change)})</span></td>
                      <td className="pr-4">{sameDay(Date.parse(`${p.dischargeDate}T12:00`), now) ? "Today" : `${dayOf(p, now)} days ago`}</td>
                      <td className="pr-4">{NURSE}</td>
                      <td className="pr-4"><Tag state={r.state} /></td>
                      <td><button onClick={() => open(p.id)} className="btn btn-sm btn-line">Open<span className="sr-only"> {p.name}</span></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {adding && <Sheet title="Add a patient" onClose={() => setAdding(false)}><AddForm now={now} onDone={() => setAdding(false)} /></Sheet>}
    </div>
  );
}

const L = ({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) => (
  <label className="block text-[15px] font-semibold">{label}{hint && <span className="block font-normal text-dim">{hint}</span>}<span className="mt-1 block font-normal">{children}</span></label>
);

function AddForm({ now, onDone }: { now: number; onDone: () => void }) {
  const today = new Date(now - new Date(now).getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
  return (
    <form
      className="grid gap-4 pt-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const get = (k: string) => String(f.get(k) ?? "").trim();
        update((c) => addPatients(c, [{
          id: `new-${uid()}`, name: get("name"), age: Number(get("age")), language: get("language"), dischargeDate: get("discharged"), diagnosis: get("diagnosis"),
          baselineWeightKg: Number(get("weight")), meds: parseMeds(get("meds")), script: {}, nextAppointment: "", phone: get("phone") || undefined,
        }]));
        onDone();
      }}
    >
      <p className="rounded-xl bg-amber-bg px-4 py-3 text-amber-ink">This is a demo. Use a made-up person, never a real patient.</p>
      <L label="Full name"><input name="name" required autoComplete="off" className={field} /></L>
      <div className="grid grid-cols-2 gap-4">
        <L label="Age"><input name="age" type="number" min={18} max={115} required className={field} /></L>
        <L label="Language"><select name="language" className={field}>{Object.entries(LANGUAGE_NAMES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></L>
        <L label="Discharge date"><input name="discharged" type="date" max={today} defaultValue={today} required className={field} /></L>
        <L label="Discharge weight (kg)"><input name="weight" type="number" step="0.1" min={30} max={300} required className={field} /></L>
      </div>
      <L label="Phone"><input name="phone" type="tel" autoComplete="off" className={field} /></L>
      <L label="Diagnosis"><input name="diagnosis" defaultValue="Heart failure" required className={field} /></L>
      <L label="Medicines" hint="One per line: name, dose, when"><textarea name="meds" rows={4} placeholder="furosemide, 40 mg, every morning" className={`${field} py-2.5`} /></L>
      <button className="btn btn-sm justify-self-start">Add patient</button>
    </form>
  );
}
