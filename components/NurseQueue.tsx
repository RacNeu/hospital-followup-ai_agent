"use client";
import { useState } from "react";
import { groupQueue } from "@/lib/queue";
import { weightSeries, type WeightPoint } from "@/lib/trend";
import { WeightTrend } from "./WeightTrend";
import { LANGUAGE_NAMES } from "@/lib/seed";
import type { CheckIn, Patient } from "@/lib/types";

type Item = { key: string; checkIn: CheckIn };

const BAND = { red: "bg-red", amber: "bg-amber", green: "bg-green" } as const;
const LABEL = { red: "Call today", amber: "Watch", green: "On track" } as const;
const TEXT = { red: "text-red", amber: "text-amber", green: "text-green" } as const;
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
      <p className="rounded-xl border border-dashed border-line p-8 text-muted">
        Check-ins land here once patients reply. Start the day 1 check-ins to begin.
      </p>
    );
  }

  return (
    <div className="space-y-8">
      <section aria-labelledby="needs-h">
        <h3 id="needs-h" className="mb-2 font-bold">
          Needs you <span className="font-normal tabular-nums text-muted">{needs.length}</span>
        </h3>
        <ul className="space-y-3">
          {reading.map((p) => (
            <li key={`reading-${p.id}`} className="flex h-[92px] overflow-hidden rounded-xl bg-white" aria-busy="true">
              <div className="w-2.5 shrink-0 bg-line" aria-hidden />
              <div className="flex-1 p-4">
                <p className="text-lg font-bold">{p.name}</p>
                <p className="reading mt-1 text-muted">Reading the reply and checking it against the discharge plan…</p>
              </div>
            </li>
          ))}
          {needs.map(({ key, checkIn }) => (
            <Card key={key} id={key} c={checkIn} patient={find(checkIn)} trend={trend(checkIn)} onApprove={onApprove} onEscalate={onEscalate} />
          ))}
          {needs.length === 0 && reading.length === 0 && (
            <li className="rounded-xl bg-white p-4 text-muted">No one needs a call right now.</li>
          )}
        </ul>
      </section>

      {onTrack.length > 0 && (
        <section aria-labelledby="ontrack-h">
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
            <h3 id="ontrack-h" className="font-bold">
              On track <span className="font-normal tabular-nums text-muted">{onTrack.length}</span>
            </h3>
            <button
              onClick={() => onTrack.forEach((i) => onApprove(i.key, i.checkIn.draftReply))}
              className={`${BTN} border border-green bg-white text-green`}
            >
              Send all {onTrack.length} on-track {onTrack.length === 1 ? "reply" : "replies"}
            </button>
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-xl bg-white">
            {onTrack.map(({ key, checkIn }) => (
              <Row key={key} id={key} c={checkIn} patient={find(checkIn)} trend={trend(checkIn)} onApprove={onApprove} onEscalate={onEscalate} />
            ))}
          </ul>
        </section>
      )}

      {sent.length > 0 && (
        <section>
          <button onClick={() => setShowSent((v) => !v)} aria-expanded={showSent} className="font-bold text-muted underline-offset-4 hover:underline">
            Sent today <span className="font-normal tabular-nums">{sent.length}</span> {showSent ? "· hide" : "· show"}
          </button>
          {showSent && (
            <ul className="mt-2 divide-y divide-line rounded-xl bg-white">
              {sent.map(({ key, checkIn }) => (
                <li key={key} className="flex gap-3 p-3 text-sm">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${BAND[checkIn.risk.level]}`} aria-hidden />
                  <span>
                    <b>{find(checkIn).name}</b> <span className="text-muted">· day {checkIn.day}</span>
                    <span className="block text-muted">{checkIn.draftReply}</span>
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
      <span className="size-2.5 shrink-0 rounded-full bg-green" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-bold">
          {patient.name} <span className="font-normal text-muted">· day {c.day}</span>
        </p>
        <p className="truncate text-sm text-muted">{c.nurseSummary}</p>
      </div>
      <div className="flex gap-2">
        <button onClick={() => setOpen(true)} className={`${BTN} border border-line px-3 text-sm`}>
          Review
        </button>
        <button onClick={() => onApprove(id, c.draftReply)} className={`${BTN} bg-care px-3 text-sm text-white`}>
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
    <li className={`flex overflow-hidden bg-white ${flat ? "" : "rounded-xl shadow-[0_1px_2px_rgba(29,42,51,0.06),0_8px_24px_-16px_rgba(29,42,51,0.25)]"}`}>
      {/* triage wristband */}
      <div className={`w-2.5 shrink-0 ${BAND[c.risk.level]}`} aria-hidden />
      <div className="min-w-0 flex-1 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-lg font-bold">
            {patient.name} <span className="font-normal text-muted">· {patient.age} · day {c.day} · {lang}</span>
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
          <p className="mt-2 text-sm text-muted">
            Answer based on the official FDA label for{" "}
            {c.labelSources.map((s, i) => (
              <a key={s.url + i} href={s.url} target="_blank" rel="noreferrer" className="mr-2 text-care underline underline-offset-2">
                {s.drug}
              </a>
            ))}
          </p>
        )}

        {c.risk.emergency ? (
          <p className="mt-3 rounded-lg bg-red/10 p-2.5 text-sm">
            Shown to the patient immediately (fixed text): <span className="italic">{c.draftReply}</span>
            <button onClick={() => onApprove(id, "")} className={`${BTN} mt-2 block border border-line bg-white text-sm text-ink`}>
              Mark as handled
            </button>
          </p>
        ) : (
          <div className="mt-3">
            <label htmlFor={`r-${id}`} className="text-sm font-bold text-muted">
              Reply in {lang}. Edit before sending.
            </label>
            <textarea
              id={`r-${id}`}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={3}
              className="mt-1 min-h-20 w-full rounded-lg border border-line bg-linen/40 p-2.5 text-[16px] leading-snug [field-sizing:content]"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={() => onApprove(id, reply)} disabled={!reply.trim()} className={`${BTN} bg-care text-white`}>
                Approve and send
              </button>
              {c.status !== "escalated" && (
                <button onClick={() => onEscalate(id)} className={`${BTN} border-2 border-red bg-white text-red`}>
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
