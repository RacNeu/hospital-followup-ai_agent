"use client";
import { useState } from "react";
import { groupQueue } from "@/lib/queue";
import { weightSeries, type WeightPoint } from "@/lib/trend";
import { WeightTrend } from "./WeightTrend";
import { StateMark } from "./StateMark";
import { LANGUAGE_NAMES } from "@/lib/seed";
import type { CheckIn, Patient } from "@/lib/types";

type Item = { key: string; checkIn: CheckIn };

const LABEL = { red: "Call today", amber: "Watch", green: "On track" } as const;
const TEXT = { red: "text-mred", amber: "text-mamber", green: "text-mgreen" } as const;
const BTN = "rounded-lg px-4 py-2 font-bold transition-[transform,opacity] duration-100 active:scale-[0.97] disabled:opacity-40";

export function NurseQueue({
  items,
  patients,
  reading,
  onApprove,
  onEscalate,
}: {
  items: Item[];
  patients: Patient[];
  reading: Patient[]; // patients whose reply the agent is reading right now
  onApprove: (key: string, reply: string) => void;
  onEscalate: (key: string) => void;
}) {
  const [showSent, setShowSent] = useState(false);
  const { needs, onTrack, sent } = groupQueue(items, (i) => i.checkIn);
  const find = (c: CheckIn) => patients.find((p) => p.id === c.patientId)!;
  const all = items.map((i) => i.checkIn);
  const trend = (c: CheckIn) => weightSeries(find(c), all).filter((pt) => pt.day <= c.day);

  if (items.length === 0 && reading.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-tape p-8 text-chalk-dim">
        Check-ins land here once patients reply. Start the day 1 check-ins to begin.
      </p>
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
            <Card key={key} id={key} c={checkIn} patient={find(checkIn)} trend={trend(checkIn)} onApprove={onApprove} onEscalate={onEscalate} />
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
              <Row key={key} id={key} c={checkIn} patient={find(checkIn)} trend={trend(checkIn)} onApprove={onApprove} onEscalate={onEscalate} />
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
  trend: WeightPoint[];
};

function Row({ id, c, patient, trend, onApprove, onEscalate }: CardProps) {
  const [open, setOpen] = useState(false);
  if (open) return <Card id={id} c={c} patient={patient} trend={trend} onApprove={onApprove} onEscalate={onEscalate} flat />;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
      <StateMark state="green" className="size-4 text-mgreen" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">
          {patient.name} <span className="font-normal text-chalk-dim">day {c.day}</span>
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

function Card({ id, c, patient, trend, onApprove, onEscalate, flat = false }: CardProps & { flat?: boolean }) {
  const [reply, setReply] = useState(c.draftReply);
  const lang = LANGUAGE_NAMES[patient.language] ?? patient.language;

  return (
    <li
      className={`overflow-hidden bg-panel ${flat ? "" : `rounded-lg border ${c.risk.level === "red" ? "border-mred/70" : "border-tape"}`}`}
    >
      <div className="min-w-0 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="flex items-baseline gap-2 text-lg font-bold">
            <StateMark state={c.risk.level} className={`size-4 self-center ${TEXT[c.risk.level]}`} />
            {patient.name}{" "}
            <span className="font-normal text-chalk-dim">
              {patient.age}, day {c.day}, {lang}
            </span>
          </p>
          <p className={`font-bold ${TEXT[c.risk.level]}`}>
            {c.risk.emergency ? "Urgent alert sent" : c.status === "escalated" ? "Call booked" : LABEL[c.risk.level]}
          </p>
        </div>

        <p className="mt-1.5 max-w-[70ch] text-pretty">{c.nurseSummary}</p>
        {c.risk.reasons.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {c.risk.reasons.map((r) => (
              <li key={r} className={`rounded-md border border-current px-2 py-0.5 text-sm tabular-nums ${TEXT[c.risk.level]}`}>
                {r}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2.5">
          <WeightTrend points={trend} baseline={patient.baselineWeightKg} />
        </div>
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

        {c.risk.emergency ? (
          <p className="mt-3 rounded-md border border-mred/40 bg-mred/10 p-2.5 text-sm">
            Shown to the patient immediately (fixed text): <span className="italic">{c.draftReply}</span>
            <button onClick={() => onApprove(id, "")} className={`${BTN} mt-2 block border border-tape bg-panel-2 text-sm text-chalk hover:bg-tape`}>
              Mark as handled
            </button>
          </p>
        ) : (
          <div className="mt-3">
            <label htmlFor={`r-${id}`} className="text-sm font-bold text-chalk-dim">
              Reply in {lang}. Edit before sending.
            </label>
            <textarea
              id={`r-${id}`}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={3}
              className="mt-1 min-h-20 w-full rounded-md border border-tape bg-glass p-2.5 text-[16px] leading-snug text-chalk caret-mamber [field-sizing:content] focus:border-chalk-dim"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={() => onApprove(id, reply)} disabled={!reply.trim()} className={`${BTN} bg-chalk text-glass hover:bg-white`}>
                Approve and send
              </button>
              {c.status !== "escalated" && (
                <button onClick={() => onEscalate(id)} className={`${BTN} border ${c.risk.level === "red" ? "border-mred text-mred hover:bg-mred/10" : "border-tape hover:bg-panel-2"}`}>
                  Book a call today
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
