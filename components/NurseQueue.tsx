"use client";
import { useState } from "react";
import { LANGUAGE_NAMES } from "@/lib/seed";
import type { CheckIn, Patient } from "@/lib/types";

const BAND = { red: "bg-red", amber: "bg-amber", green: "bg-green" } as const;
const LABEL = { red: "Call today", amber: "Watch", green: "On track" } as const;
const TEXT = { red: "text-red", amber: "text-amber", green: "text-green" } as const;

export function NurseQueue({
  items,
  patients,
  onApprove,
  onEscalate,
}: {
  items: { key: string; checkIn: CheckIn }[];
  patients: Patient[];
  onApprove: (key: string, reply: string) => void;
  onEscalate: (key: string) => void;
}) {
  if (items.length === 0) {
    return <p className="rounded-xl border border-dashed border-line p-8 text-muted">Check-ins land here for review once patients reply.</p>;
  }
  return (
    <ul className="space-y-3">
      {items.map(({ key, checkIn }) => (
        <Card key={key} id={key} c={checkIn} patient={patients.find((p) => p.id === checkIn.patientId)!} onApprove={onApprove} onEscalate={onEscalate} />
      ))}
    </ul>
  );
}

function Card({
  id,
  c,
  patient,
  onApprove,
  onEscalate,
}: {
  id: string;
  c: CheckIn;
  patient: Patient;
  onApprove: (key: string, reply: string) => void;
  onEscalate: (key: string) => void;
}) {
  const [reply, setReply] = useState(c.draftReply);
  const done = c.status === "approved";
  const lang = LANGUAGE_NAMES[patient.language] ?? patient.language;

  return (
    <li className={`flex overflow-hidden rounded-xl bg-white ${done ? "opacity-60" : ""}`}>
      {/* triage wristband */}
      <div className={`w-2.5 shrink-0 ${BAND[c.risk.level]}`} aria-hidden />
      <div className="min-w-0 flex-1 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="text-lg font-bold">
            {patient.name} <span className="font-normal text-muted">· day {c.day} · {lang}</span>
          </p>
          <p className={`font-bold ${TEXT[c.risk.level]}`}>
            {c.risk.emergency ? "Emergency message sent" : LABEL[c.risk.level]}
            {c.status === "escalated" && !c.risk.emergency && " · call booked"}
            {done && " · reply sent"}
          </p>
        </div>

        <p className="mt-1.5 max-w-[70ch]">{c.nurseSummary}</p>
        {c.risk.reasons.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {c.risk.reasons.map((r) => (
              <li key={r} className={`rounded-md border px-2 py-0.5 text-sm ${TEXT[c.risk.level]} border-current`}>
                {r}
              </li>
            ))}
          </ul>
        )}
        {c.labelSources.length > 0 && (
          <p className="mt-2 text-sm text-muted">
            Checked against FDA label:{" "}
            {c.labelSources.map((s, i) => (
              <a key={s.url + i} href={s.url} target="_blank" rel="noreferrer" className="mr-2 text-care underline">
                {s.drug}
              </a>
            ))}
          </p>
        )}

        {!done && !c.risk.emergency && (
          <div className="mt-3">
            <label htmlFor={`r-${id}`} className="text-sm font-bold text-muted">
              Reply to {patient.name.split(" ")[0]} ({lang}), edit before sending
            </label>
            <textarea
              id={`r-${id}`}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              rows={3}
              className="mt-1 w-full rounded-lg border border-line p-2.5 text-[16px] leading-snug"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={() => onApprove(id, reply)} disabled={!reply.trim()} className="rounded-lg bg-care px-4 py-2 font-bold text-white disabled:opacity-40">
                Approve and send
              </button>
              {c.status !== "escalated" && (
                <button onClick={() => onEscalate(id)} className="rounded-lg border-2 border-red px-4 py-2 font-bold text-red">
                  Book a call today
                </button>
              )}
            </div>
          </div>
        )}
        {c.risk.emergency && (
          <p className="mt-3 rounded-lg bg-red/10 p-2.5 text-sm">
            Fixed emergency message shown to the patient immediately: <span className="italic">{c.draftReply}</span>
          </p>
        )}
      </div>
    </li>
  );
}
