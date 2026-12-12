"use client";
import { useEffect, useState } from "react";
import { groupQueue } from "@/lib/queue";
import { weightSeries, type WeightPoint } from "@/lib/trend";
import { WeightTrend } from "./WeightTrend";
import { StateMark } from "./StateMark";
import { LANGUAGE_NAMES } from "@/lib/seed";
import { isLang, LANGS, numbersKept, type Lang } from "@/lib/translate";
import type { CheckIn, Patient } from "@/lib/types";
import { Translated, translateText } from "./Translated";

type Item = { key: string; checkIn: CheckIn };

const LABEL = { red: "Call today", amber: "Watch", green: "On track" } as const;
const TEXT = { red: "text-mred", amber: "text-mamber", green: "text-mgreen" } as const;
const BTN = "rounded-lg px-4 py-2 font-bold transition-[transform,opacity] duration-100 active:scale-[0.97] disabled:opacity-40";

export function NurseQueue({
  items,
  patients,
  reading,
  readIn,
  onStart,
  onApprove,
  onEscalate,
  onOpenPatient,
}: {
  items: Item[];
  patients: Patient[];
  reading: Patient[]; // patients whose reply the agent is reading right now
  readIn: Lang; // the language the nurse reads in
  onStart: () => void;
  onApprove: (key: string, reply: string) => void;
  onEscalate: (key: string) => void;
  onOpenPatient: (id: string) => void;
}) {
  const [showSent, setShowSent] = useState(false);
  const { needs, onTrack, sent } = groupQueue(items, (i) => i.checkIn);
  const find = (c: CheckIn) => patients.find((p) => p.id === c.patientId)!;
  const all = items.map((i) => i.checkIn);
  const trend = (c: CheckIn) => weightSeries(find(c), all).filter((pt) => pt.day <= c.day);

  if (items.length === 0 && reading.length === 0) {
    return (
      <div className="rounded-lg border border-tape bg-panel p-5 sm:p-8">
        <h3 className="text-2xl font-bold tracking-tight">{patients.length} patients went home today</h3>
        <ul className="mt-5 divide-y divide-tape border-y border-tape">
          {patients.map((p) => (
            <li key={p.id} className="flex flex-wrap items-baseline gap-x-6 gap-y-1 py-3">
              <b className="min-w-40 text-lg">{p.name}</b>
              <span className="min-w-32 text-chalk-dim">
                {p.age}, {LANGUAGE_NAMES[p.language] ?? p.language}
              </span>
              <span>
                <span className="font-marker text-xl">{p.baselineWeightKg.toFixed(1)}</span> kg at discharge
              </span>
            </li>
          ))}
        </ul>
        <button onClick={onStart} className={`${BTN} mt-6 bg-chalk px-5 py-3 text-glass hover:bg-white`}>
          Send day 1 check-ins
        </button>
        <p className="mt-3 max-w-[60ch] text-chalk-dim">Each patient gets the daily questions in their own language. Their answers land here, most urgent first.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="needs-h">
        <h3 id="needs-h" className="mb-2 font-bold">
          Needs you <span className="font-normal tabular-nums text-chalk-dim">{needs.length}</span>
        </h3>
        <ul className="space-y-3">
          {reading.map((p) => (
            <li key={`reading-${p.id}`} className="flex h-[92px] overflow-hidden rounded-lg border border-tape bg-panel" aria-busy="true">
              <div className="flex-1 p-4">
                <p className="text-lg font-bold">{p.name}</p>
                <p className="reading mt-1 text-chalk-dim">Reading the reply and checking it against the discharge plan…</p>
              </div>
            </li>
          ))}
          {needs.map(({ key, checkIn }) => (
            <Card key={key} id={key} c={checkIn} patient={find(checkIn)} trend={trend(checkIn)} readIn={readIn} onApprove={onApprove} onEscalate={onEscalate} onOpenPatient={onOpenPatient} />
          ))}
          {needs.length === 0 && reading.length === 0 && (
            <li className="rounded-lg border border-tape p-4 text-chalk-dim">No one needs a call right now.</li>
          )}
        </ul>
      </section>

      {onTrack.length > 0 && (
        <section aria-labelledby="ontrack-h">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="ontrack-h" className="font-bold">
              On track <span className="font-normal tabular-nums text-chalk-dim">{onTrack.length}</span>
            </h3>
            <button
              onClick={() => onTrack.forEach((i) => onApprove(i.key, i.checkIn.draftReply))}
              className={`${BTN} border border-mgreen text-mgreen hover:bg-mgreen/10`}
            >
              Send all {onTrack.length} on-track {onTrack.length === 1 ? "reply" : "replies"}
            </button>
          </div>
          <ul className="divide-y divide-tape overflow-hidden rounded-lg border border-tape bg-panel">
            {onTrack.map(({ key, checkIn }) => (
              <Row key={key} id={key} c={checkIn} patient={find(checkIn)} trend={trend(checkIn)} readIn={readIn} onApprove={onApprove} onEscalate={onEscalate} onOpenPatient={onOpenPatient} />
            ))}
          </ul>
        </section>
      )}

      {sent.length > 0 && (
        <section>
          <button onClick={() => setShowSent((v) => !v)} aria-expanded={showSent} className="font-bold text-chalk-dim underline-offset-4 hover:underline">
            Sent today <span className="font-normal tabular-nums">{sent.length}</span>{" "}
            <span className="font-normal">{showSent ? "(hide)" : "(show)"}</span>
          </button>
          {showSent && (
            <ul className="mt-2 divide-y divide-tape rounded-lg border border-tape bg-panel">
              {sent.map(({ key, checkIn }) => (
                <li key={key} className="flex gap-3 p-3 text-sm">
                  <StateMark state={checkIn.risk.level} className={`mt-0.5 size-4 ${TEXT[checkIn.risk.level]}`} />
                  <span>
                    <b>{find(checkIn).name}</b> <span className="text-chalk-dim">day {checkIn.day}</span>
                    <span className="block text-chalk-dim">{checkIn.draftReply}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}

type CardProps = {
  id: string;
  c: CheckIn;
  patient: Patient;
  onApprove: (key: string, reply: string) => void;
  onEscalate: (key: string) => void;
  onOpenPatient: (id: string) => void;
  trend: WeightPoint[];
  readIn: Lang;
};

function Row({ id, c, patient, trend, readIn, onApprove, onEscalate, onOpenPatient }: CardProps) {
  const [open, setOpen] = useState(false);
  if (open) return <Card id={id} c={c} patient={patient} trend={trend} readIn={readIn} onApprove={onApprove} onEscalate={onEscalate} onOpenPatient={onOpenPatient} flat />;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
      <StateMark state="green" className="size-4 text-mgreen" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">
          <button onClick={() => onOpenPatient(patient.id)} className="font-bold underline decoration-tape underline-offset-4 hover:decoration-chalk">
              {patient.name}
            </button> <span className="font-normal text-chalk-dim">day {c.day}</span>
        </p>
        <p className="truncate text-sm text-chalk-dim">{c.nurseSummary}</p>
      </div>
      <div className="flex gap-2">
        <button onClick={() => setOpen(true)} className={`${BTN} border border-tape px-3 text-sm hover:bg-panel-2`}>
          Review
        </button>
        <button onClick={() => onApprove(id, c.draftReply)} className={`${BTN} bg-chalk px-3 text-sm text-glass hover:bg-white`}>
          Send reply
        </button>
      </div>
    </li>
  );
}

function Card({ id, c, patient, trend, readIn, onApprove, onEscalate, onOpenPatient, flat = false }: CardProps & { flat?: boolean }) {
  const [reply, setReply] = useState(c.draftReply);
  const lang = LANGUAGE_NAMES[patient.language] ?? patient.language;
  const first = patient.name.split(" ")[0];
  const foreign = patient.language !== readIn;
  const [converting, setConverting] = useState(false);
  const [convertError, setConvertError] = useState<string | null>(null);

  // translate an edited reply only once typing pauses
  const [settledText, setSettledText] = useState(c.draftReply);
  useEffect(() => {
    const t = setTimeout(() => setSettledText(reply), 900);
    return () => clearTimeout(t);
  }, [reply]);
  const settled = settledText === reply;

  async function convert() {
    if (!isLang(patient.language)) return;
    setConverting(true);
    setConvertError(null);
    try {
      const out = await translateText(reply, patient.language);
      setReply(out);
      if (!numbersKept(reply, out)) setConvertError("A number changed in translation. Check the reply before you send it.");
    } catch {
      setConvertError(`Could not translate to ${lang}. Your text is unchanged; try again.`);
    } finally {
      setConverting(false);
    }
  }

  return (
    <li
      className={`@container overflow-hidden bg-panel ${flat ? "" : `rounded-lg border ${c.risk.level === "red" ? "border-mred/70" : "border-tape"}`}`}
    >
      <div className="min-w-0 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="flex items-baseline gap-2 text-lg font-bold">
            <StateMark state={c.risk.level} className={`size-4 self-center ${TEXT[c.risk.level]}`} />
            <button onClick={() => onOpenPatient(patient.id)} className="font-bold underline decoration-tape underline-offset-4 hover:decoration-chalk">
              {patient.name}
            </button>{" "}
            <span className="font-normal text-chalk-dim">
              {patient.age}, day {c.day}, {lang}
            </span>
          </p>
          <p className={`font-bold ${TEXT[c.risk.level]}`}>
            {c.risk.emergency ? "Urgent alert sent" : c.status === "escalated" ? "Call booked" : LABEL[c.risk.level]}
          </p>
        </div>

        {/* evidence beside the action once the card is wide enough */}
        <div className="mt-3 grid gap-x-8 gap-y-4 @3xl:grid-cols-2">
          <div className="space-y-3">
            <div>
              <p className="max-w-[70ch] text-pretty">{c.nurseSummary}</p>
              <Translated text={c.nurseSummary} from="en" to={readIn} className="mt-1.5 max-w-[70ch]" />
            </div>
            {c.risk.reasons.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {c.risk.reasons.map((r) => (
                  <li key={r} className={`rounded-md border border-current px-2 py-0.5 text-sm tabular-nums ${TEXT[c.risk.level]}`}>
                    {r}
                  </li>
                ))}
              </ul>
            )}
            <WeightTrend points={trend} baseline={patient.baselineWeightKg} />
            {c.patientText && (
              <div>
                <h4 className="text-sm font-bold text-chalk-dim">What {first} said</h4>
                <p lang={patient.language} className="mt-1 max-w-[70ch] text-pretty">
                  {c.patientText}
                </p>
                <Translated text={c.patientText} from={patient.language} to={readIn} className="mt-2 max-w-[70ch] border-t border-tape pt-2" />
              </div>
            )}
          </div>

          {c.risk.emergency ? (
            <div className="self-start rounded-md border border-mred/40 bg-mred/10 p-3">
              <h4 className="text-sm font-bold">Already shown to {first} (fixed text)</h4>
              <p lang={patient.language} className="mt-1">
                {c.draftReply}
              </p>
              <Translated text={c.draftReply} from={patient.language} to={readIn} className="mt-2 border-t border-mred/30 pt-2" noteClass="text-chalk" />
              <button onClick={() => onApprove(id, "")} className={`${BTN} mt-3 border border-tape bg-panel-2 hover:bg-tape`}>
                Mark as handled
              </button>
            </div>
          ) : (
            <div>
              <label htmlFor={`r-${id}`} className="text-sm font-bold text-chalk-dim">
                Reply in {lang}. Edit before sending.
              </label>
              <textarea
                id={`r-${id}`}
                lang={patient.language}
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                rows={3}
                className="mt-1 min-h-20 w-full rounded-md border border-tape bg-glass p-2.5 text-[16px] leading-snug text-chalk caret-mamber [field-sizing:content] focus:border-chalk-dim"
              />
              {foreign &&
                (settled ? (
                  <Translated text={reply} from={patient.language} to={readIn} className="mt-2 max-w-[70ch]" />
                ) : (
                  <p className="mt-2 text-sm text-chalk-dim">Waiting for you to finish typing…</p>
                ))}
              {c.labelSources.length > 0 && (
                <p className="mt-2 text-sm text-chalk-dim">
                  Answer based on the official FDA label for{" "}
                  {c.labelSources.map((s, i) => (
                    <a key={s.url + i} href={s.url} target="_blank" rel="noreferrer" className="mr-2 text-chalk underline underline-offset-2">
                      {s.drug}
                    </a>
                  ))}
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button onClick={() => onApprove(id, reply)} disabled={!reply.trim() || converting} className={`${BTN} bg-chalk text-glass hover:bg-white`}>
                  Approve and send
                </button>
                {c.status !== "escalated" && (
                  <button
                    onClick={() => onEscalate(id)}
                    className={`${BTN} border ${c.risk.level === "red" ? "border-mred text-mred hover:bg-mred/10" : "border-tape hover:bg-panel-2"}`}
                  >
                    Book a call today
                  </button>
                )}
                {foreign && reply !== c.draftReply && (
                  <button onClick={convert} disabled={!reply.trim() || converting} className={`${BTN} border border-tape hover:bg-panel-2`}>
                    {converting ? "Translating…" : `Translate my text to ${lang}`}
                  </button>
                )}
              </div>
              {foreign && (
                <p className="mt-2 text-sm text-chalk-dim" role="status">
                  {convertError ?? `You can write in ${LANGS[readIn]}, then translate it to ${lang}.`}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
