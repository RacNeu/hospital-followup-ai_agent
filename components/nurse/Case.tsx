"use client";
import { useState } from "react";
import Link from "next/link";
import { Translated, translateText } from "@/components/Translated";
import { because, clock, firstName, freeSlots, OUTCOMES, sameDay, finishCall, type Item, type Outcome, type Row } from "@/lib/care";
import { LANGUAGE_NAMES } from "@/lib/seed";
import { book, draftReply, reply, update } from "@/lib/store";
import type { Lang } from "@/lib/translate";
import type { Answers } from "@/lib/types";
import { ago, dayName, field, stamp, Tag, useWard } from "./ui";

const said = (a: Answers): [string, boolean][] => [
  ...(a.weightKg !== null ? [[`Weight ${a.weightKg.toFixed(1)} kg`, false] as [string, boolean]] : []),
  ...(a.chestPain ? [["Chest pain", true] as [string, boolean]] : []),
  ...(a.breathlessAtRest ? [["Short of breath at rest", true] as [string, boolean]] : []),
  ...(a.fainted ? [["Fainted", true] as [string, boolean]] : []),
  ...(a.breathlessLyingDown ? [["Short of breath lying down", true] as [string, boolean]] : []),
  ...(a.ankleSwelling === "worse" ? [["Ankles more swollen", true] as [string, boolean]] : []),
  ...(a.dizziness ? [["Dizzy", true] as [string, boolean]] : []),
  ...a.missedMeds.map((m) => [`Missed ${m}`, true] as [string, boolean]),
];
const VIA = { form: "Daily check-in", message: "Check-in by message", chat: "Message outside check-in", camera: "Home camera", missed: "No reply" } as const;

/** What a patient reported, as short facts. */
export function Facts({ item }: { item: Item }) {
  const facts = said(item.checkIn.answers);
  if (item.via === "missed" || item.via === "camera" || facts.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {facts.map(([t, warn]) => (
        <li key={t} className={`rounded-lg px-2.5 py-1 text-[15px] ${warn ? "bg-amber-bg font-semibold text-amber-ink" : "bg-bg"}`}>{t}</li>
      ))}
      {facts.every(([, w]) => !w) && item.via === "form" && <li className="rounded-lg bg-bg px-2.5 py-1 text-[15px]">No symptoms ticked</li>}
    </ul>
  );
}

/** Everything a nurse needs to settle one patient: why they are here, the call, and the reply. */
export function Case({ row, full = true }: { row: Row; full?: boolean }) {
  const { now } = useWard();
  const p = row.patient;
  const first = firstName(p);
  const needsCall = row.open.some((i) => i.checkIn.risk.level === "red") || row.call;
  const settled = row.open.length === 0;

  return (
    <div>
      {full && (
        <div className="mb-5">
          <p className="text-dim">
            {p.age}, speaks {LANGUAGE_NAMES[p.language] ?? p.language}. {p.phone && <>Phone <b className="text-navy">{p.phone}</b>.</>}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            <Tag state={row.state}>{row.state === "booked" && row.call ? `Call ${dayName(row.call.due, now).toLowerCase()} at ${clock(row.call.due)}` : undefined}</Tag>
            <Link href={`/nurse/patients/${p.id}`} className="link">Open full record</Link>
          </div>
        </div>
      )}
      {settled && !row.call && <p className="rounded-xl bg-soft px-4 py-3.5">{row.checkedInToday ? `Nothing is waiting for you. ${first} has checked in today.` : `Nothing is waiting for you. ${first} has not checked in yet today.`}</p>}
      {needsCall && <CallBox key={row.call?.id ?? "new"} row={row} />}
      <ul className="mt-5 grid gap-5">
        {row.open.map((i) => (
          <li key={i.key} className="border-t border-line pt-5 first:border-0 first:pt-0">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h3 className="font-bold">{because(i.checkIn.risk.reasons) || (i.checkIn.patientText ? "Wrote a note to read" : "Nothing to act on")}</h3>
              <p className="text-[15px] text-dim">{VIA[i.via]}, {ago(i.at, now).toLowerCase()}</p>
            </div>
            <div className="mt-2.5 grid gap-3">
              <Facts item={i} />
              {i.checkIn.patientText && <Words text={i.checkIn.patientText} language={p.language} first={first} />}
              {i.checkIn.nurseSummary && i.checkIn.patientText && i.via !== "camera" && (
                <p className="text-[15px] text-dim"><b className="text-navy">AI summary.</b> {i.checkIn.nurseSummary}</p>
              )}
              {(i.via === "camera" || i.via === "missed") && <p>{i.checkIn.nurseSummary}</p>}
              <Reply key={`${i.key}-${i.draft ?? "ready"}`} item={i} language={p.language} first={first} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Words({ text, language, first }: { text: string; language: string; first: string }) {
  const { readIn } = useWard();
  return (
    <blockquote className="rounded-xl bg-bg px-4 py-3">
      <p className="text-[15px] font-semibold">In {first}’s own words{language !== readIn && `, in ${LANGUAGE_NAMES[language] ?? language}`}</p>
      <p lang={language} className="mt-1 whitespace-pre-line">{text}</p>
      <Translated text={text} from={language} to={readIn} className="mt-2 border-t border-line pt-2" />
    </blockquote>
  );
}

function Reply({ item, language, first }: { item: Item; language: string; first: string }) {
  const { readIn, now } = useWard();
  const [text, setText] = useState(item.checkIn.draftReply);
  const [made, setMade] = useState<{ from: string; out: string } | null>(null);
  const [turning, setTurning] = useState<"busy" | "failed" | null>(null);
  const c = item.checkIn;
  const other = language !== readIn ? (LANGUAGE_NAMES[language] ?? language) : null;
  const own = !!text.trim() && text !== c.draftReply && text !== made?.out; // the nurse's own words, maybe not in the patient's language
  const slow = item.draft === "writing" && now - item.at > 90_000;
  const box = `reply-${item.key}`;
  if (c.risk.emergency) {
    return (
      <div className="rounded-xl bg-alert-bg px-4 py-3">
        <p className="text-[15px] font-semibold text-alert-ink">Sent to {first} at once (approved fixed text)</p>
        <p lang={language} className="mt-1">{c.draftReply}</p>
        <Translated text={c.draftReply} from={language} to={readIn} className="mt-2 border-t border-[#F0CFCB] pt-2" />
      </div>
    );
  }
  if (item.replied) return <p className="text-[15px] text-dim">Message sent at {clock(item.replied)}. {c.risk.level === "red" && `${first} still needs a call.`}</p>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) reply(c.patientId, item.key, text.trim());
      }}
    >
      <label htmlFor={box} className="text-[15px] font-semibold">
        Reply to {first}{other && ` in ${other}`}{c.draftReply && item.draft !== "writing" && <span className="font-normal text-dim">, drafted for you to check</span>}
      </label>
      {item.draft === "writing" && !slow && <p role="status" aria-busy="true" className="mt-1 text-[15px] text-dim">The AI is writing a draft. You can also write your own now.</p>}
      {(item.draft === "failed" || slow) && (
        <p role="status" className="mt-1 text-[15px] text-amber-ink">
          No draft this time. Write your own, or <button type="button" onClick={() => draftReply(item.key)} className="font-semibold underline underline-offset-4">ask the AI again</button>.
        </p>
      )}
      <textarea id={box} lang={language} value={text} onChange={(e) => setText(e.target.value)} rows={4} readOnly={turning === "busy"} className={`${field} mt-1.5 block resize-y py-2.5 leading-normal`} />
      {text && text === c.draftReply && <Translated text={text} from={language} to={readIn} className="mt-2 rounded-xl bg-bg px-3.5 py-2.5 text-[15px]" />}
      {made && text === made.out && <p className="mt-2 rounded-xl bg-bg px-3.5 py-2.5 text-[15px]">{made.from}<span className="mt-0.5 block text-sm text-dim">What you wrote. The {other} above is a machine translation.</span></p>}
      {turning === "failed" && <p role="alert" className="mt-2 text-[15px] text-alert-ink">The translation did not work. Try again in a moment.</p>}
      {c.labelSources.length > 0 && (
        <p className="mt-2 text-[15px]">
          Based on the official label:{" "}
          {c.labelSources.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noreferrer" className="link mr-2">{s.drug} (FDA)</a>)}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2.5">
        <button type="submit" disabled={!text.trim() || turning === "busy"} className="btn btn-sm">Send reply</button>
        {other && own && (
          <button
            type="button"
            disabled={turning === "busy"}
            onClick={async () => {
              setTurning("busy");
              try {
                const out = await translateText(text.trim(), language as Lang);
                setMade({ from: text.trim(), out });
                setText(out);
                setTurning(null);
              } catch {
                setTurning("failed");
              }
            }}
            className="btn btn-sm btn-line"
          >
            {turning === "busy" ? "Translating…" : `Translate my words to ${other}`}
          </button>
        )}
      </div>
    </form>
  );
}

function CallBox({ row }: { row: Row }) {
  const { care, now } = useWard();
  const [step, setStep] = useState<"idle" | "pick" | "record">("idle");
  const [outcome, setOutcome] = useState<Outcome>("reached");
  const [note, setNote] = useState("");
  const { patient: p, call } = row;
  const first = firstName(p);
  const newer = call && row.state === "urgent";

  if (step === "record" && call) {
    return (
      <form
        className="rounded-2xl bg-soft p-4"
        onSubmit={(e) => {
          e.preventDefault();
          update((c, t) => finishCall(c, call.id, outcome, note, t));
          setStep("idle");
        }}
      >
        <p className="text-lg font-bold">Call {first}{p.phone && `: ${p.phone}`}</p>
        <fieldset className="mt-3 grid gap-2">
          <legend className="mb-2 text-[15px] font-semibold">How did it go?</legend>
          {(Object.keys(OUTCOMES) as Outcome[]).map((o) => (
            <label key={o} className="flex min-h-11 items-center gap-3 rounded-xl bg-white px-3.5 ring-1 ring-line has-checked:ring-2 has-checked:ring-teal">
              <input type="radio" name="outcome" checked={outcome === o} onChange={() => setOutcome(o)} className="size-4 accent-teal" /> {OUTCOMES[o]}
            </label>
          ))}
        </fieldset>
        <label htmlFor="call-note" className="mt-3 block text-[15px] font-semibold">Note for the record</label>
        <textarea id="call-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="What you heard and what you agreed" className={`${field} mt-1.5 py-2.5`} />
        <div className="mt-3 flex gap-2">
          <button className="btn btn-sm">Save call</button>
          <button type="button" onClick={() => setStep("idle")} className="btn btn-sm btn-line">Back</button>
        </div>
      </form>
    );
  }
  return (
    <div className={`rounded-2xl p-4 ${call && !newer ? "bg-soft" : "bg-alert-bg"}`}>
      <p className="text-lg font-bold">
        {newer ? `New warning sign since you booked the ${clock(call.due)} call` : call ? `Call ${first} ${dayName(call.due, now).toLowerCase()} at ${clock(call.due)}` : `${first} needs a call today`}
      </p>
      <p className="mt-0.5 text-[15px]">{call ? (call.tries ? `No answer so far, ${call.tries} ${call.tries === 1 ? "try" : "tries"}.` : `${first} has been told the time.`) : `${first} gets a message with the time you choose.`}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => {
            if (!call) book(p.id, Math.ceil(now / 60_000) * 60_000);
            setStep("record");
          }}
          className="btn btn-sm"
        >
          {call ? "Record the call" : "Call now"}
        </button>
        <button onClick={() => setStep(step === "pick" ? "idle" : "pick")} aria-expanded={step === "pick"} className="btn btn-sm btn-line">{call ? "Change time" : "Book a time"}</button>
      </div>
      {step === "pick" && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Free times">
          {freeSlots(care.tasks, now).map((t) => (
            <button key={t} onClick={() => (book(p.id, t), setStep("idle"))} className="min-h-11 rounded-xl bg-white px-4 font-semibold tabular-nums ring-1 ring-line hover:ring-2 hover:ring-teal">
              {sameDay(t, now) ? clock(t) : stamp(t, now)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
