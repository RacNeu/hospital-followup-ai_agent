"use client";
import { groupQueue } from "@/lib/queue";
import { LANGUAGE_NAMES } from "@/lib/seed";
import type { Lang } from "@/lib/translate";
import { weightSeries } from "@/lib/trend";
import type { ChatMsg, CheckIn, Patient } from "@/lib/types";
import { StateMark } from "./StateMark";
import { Translated } from "./Translated";
import { WeightTrend } from "./WeightTrend";

const TEXT = { red: "text-mred", amber: "text-mamber", green: "text-mgreen" } as const;
const STATE = { red: "Call today", amber: "Watch", green: "On track" } as const;
const RANK = { red: 0, amber: 1, green: 2 } as const;
const WHO: Record<ChatMsg["from"], string> = { agent: "Homeward (automatic)", nurse: "Nurse", system: "Urgent, fixed text", patient: "" };

/** Every patient on the left, the chosen patient's record on the right. */
export function Patients({ patients, checkIns, chats, selected, readIn, onSelect, onOpenQueue }: {
  patients: Patient[];
  checkIns: CheckIn[];
  chats: Record<string, ChatMsg[]>;
  selected: Patient;
  readIn: Lang;
  onSelect: (id: string) => void;
  onOpenQueue: () => void;
}) {
  const latest = (id: string) => checkIns.filter((c) => c.patientId === id).at(-1);
  const rank = (p: Patient) => (latest(p.id) ? RANK[latest(p.id)!.risk.level] : 3);
  const sorted = [...patients].sort((a, b) => rank(a) - rank(b));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <ul className="divide-y divide-tape overflow-hidden rounded-lg border border-tape bg-panel" aria-label="All patients, most urgent first">
        {sorted.map((p) => {
          const c = latest(p.id);
          const kg = weightSeries(p, checkIns).at(-1)!.kg;
          const delta = kg - p.baselineWeightKg;
          return (
            <li key={p.id}>
              <button
                onClick={() => onSelect(p.id)}
                aria-pressed={p.id === selected.id}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 ${p.id === selected.id ? "bg-panel-2" : "hover:bg-panel-2/60"}`}
              >
                <span className="size-4 shrink-0">{c && <StateMark state={c.risk.level} className={`size-4 ${TEXT[c.risk.level]}`} />}</span>
                <span className="min-w-0 flex-1">
                  <b className={`block truncate ${p.id === selected.id ? "underline decoration-2 underline-offset-4" : ""}`}>{p.name}</b>
                  <span className="text-sm text-chalk-dim">
                    {p.age}, {LANGUAGE_NAMES[p.language] ?? p.language}
                  </span>
                </span>
                <span className="text-right text-sm tabular-nums">
                  <b className="block">{kg.toFixed(1)} kg</b>
                  <span className="text-chalk-dim">{c ? `${delta < 0 ? "−" : "+"}${Math.abs(delta).toFixed(1)}` : "at discharge"}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <PatientRecord key={selected.id} patient={selected} checkIns={checkIns} messages={chats[selected.id] ?? []} readIn={readIn} onOpenQueue={onOpenQueue} />
    </div>
  );
}

function PatientRecord({ patient, checkIns, messages, readIn, onOpenQueue }: {
  patient: Patient;
  checkIns: CheckIn[];
  messages: ChatMsg[];
  readIn: Lang;
  onOpenQueue: () => void;
}) {
  const own = checkIns.filter((c) => c.patientId === patient.id);
  const last = own.at(-1);
  const { needs, onTrack } = groupQueue(own);
  const open = needs.length + onTrack.length; // what the queue really shows, not every old draft
  const discharged = new Date(`${patient.dischargeDate}T12:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const first = patient.name.split(" ")[0];
  return (
    <article className="@container rounded-lg border border-tape bg-panel p-5" aria-labelledby="record-h">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h3 id="record-h" className="text-2xl font-bold tracking-tight">
          {patient.name}
        </h3>
        {last && (
          <p className={`flex items-center gap-2 font-bold ${TEXT[last.risk.level]}`}>
            <StateMark state={last.risk.level} className="size-4" /> {STATE[last.risk.level]}
          </p>
        )}
      </div>
      <dl className="mt-3 grid gap-x-8 gap-y-3 @2xl:grid-cols-2">
        {[
          ["Diagnosis", patient.diagnosis],
          ["Age and language", `${patient.age}, ${LANGUAGE_NAMES[patient.language] ?? patient.language}`],
          ["Discharged", `${discharged}, at ${patient.baselineWeightKg.toFixed(1)} kg`],
          ["Next appointment", patient.nextAppointment],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-sm text-chalk-dim">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-x-8 gap-y-6 @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-6">
          <section>
            <h4 className="mb-2 font-bold">Weight</h4>
            {weightSeries(patient, checkIns).length > 1 ? (
              <WeightTrend points={weightSeries(patient, checkIns)} baseline={patient.baselineWeightKg} />
            ) : (
              <p className="text-chalk-dim">No weight reported since discharge.</p>
            )}
          </section>
          {last && last.risk.reasons.length > 0 && (
            <section>
              <h4 className="mb-2 font-bold">Latest warning signs</h4>
              <ul className="space-y-1">
                {last.risk.reasons.map((r) => (
                  <li key={r} className={TEXT[last.risk.level]}>
                    {r}
                  </li>
                ))}
              </ul>
            </section>
          )}
          {open > 0 && (
            <button onClick={onOpenQueue} className="rounded-lg border border-tape px-4 py-2 font-bold hover:bg-panel-2">
              {open} waiting in the nurse queue
            </button>
          )}
          <section>
            <h4 className="mb-2 font-bold">Medicines</h4>
            <ul className="divide-y divide-tape border-y border-tape">
              {patient.meds.map((m) => (
                <li key={m.name} className="py-2">
                  <b>{m.name}</b> {m.dose}
                  <span className="block text-sm text-chalk-dim">
                    {m.schedule}
                    {m.isDiuretic && ", water pill"}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section>
          <h4 className="mb-2 font-bold">Messages with {first}, newest first</h4>
          {messages.length === 0 ? (
            <p className="text-chalk-dim">No messages yet. The first check-in goes out on day 1.</p>
          ) : (
            <ol className="max-h-[60svh] divide-y divide-tape overflow-y-auto border-y border-tape pr-2" tabIndex={0} aria-label={`Messages with ${first}`}>
              {messages.map((m, i) => ({ m, i })).reverse().map(({ m, i }) => (
                <li key={i} className="py-3">
                  <p className="text-sm text-chalk-dim">
                    <b className={m.from === "system" ? "text-mred" : m.from === "patient" ? "text-chalk" : ""}>{m.from === "patient" ? first : WHO[m.from]}</b>, day {m.day}
                    {m.voice && ", voice message"}
                  </p>
                  <p lang={patient.language} className="mt-0.5 max-w-[70ch] whitespace-pre-line text-pretty">
                    {m.text}
                  </p>
                  {m.from === "patient" && <Translated text={m.text} from={patient.language} to={readIn} className="mt-1.5 max-w-[70ch] border-l-2 border-tape pl-3" />}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </article>
  );
}
