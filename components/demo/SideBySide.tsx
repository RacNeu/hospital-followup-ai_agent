"use client";
import { useState } from "react";
import Link from "next/link";
import { Mark } from "@/components/Brand";
import { openCall, sameDay } from "@/lib/care";
import { resetDemo, tomorrow, useCare, useNow } from "@/lib/store";

const STEPS = [
  ["María checks in", "On the phone, start the check-in. Enter 70 kg, then tick short of breath lying down and more swollen ankles."],
  ["Ana books a call", "María is now at the top of the nurse’s queue, with the reasons. Choose Book a call, then a time."],
  ["María hears from Pip", "Back on the phone, Pip says when Ana will call. Record the call on the nurse side when it is done."],
  ["The next day", "Choose Skip to tomorrow, then check in again with 69.2 kg and none of the symptoms."],
];

/** Both real apps on one screen, sharing one record in this browser. */
export function SideBySide() {
  const care = useCare();
  const now = useNow();
  const [side, setSide] = useState<"patient" | "nurse">("patient");
  const [run, setRun] = useState(0);

  // which step of the story comes next, read from the record itself
  const maria = care?.items.filter((i) => i.checkIn.patientId === "maria" && sameDay(i.at, now) && i.via === "form") ?? [];
  const called = !!care?.tasks.some((t) => t.patientId === "maria" && t.kind === "call" && t.done);
  const step = !care ? 0 : care.offset > 0 ? (maria.length ? 4 : 3) : called ? 3 : openCall(care, "maria") ? 2 : maria.length ? 1 : 0;

  return (
    <div className="min-h-dvh bg-bg">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 pt-5 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight"><Mark /> Homeward</Link>
        <div className="flex flex-wrap gap-2.5">
          <button onClick={tomorrow} className="btn btn-sm">Skip to tomorrow</button>
          <button onClick={() => (resetDemo(), setRun(run + 1))} className="btn btn-sm btn-line">Reset the sample</button>
        </div>
      </header>
      <main className="px-5 pb-8 pt-4 lg:px-8">
        <h1 className="text-[clamp(26px,3vw,36px)] font-extrabold tracking-[-0.025em]">Both apps, side by side</h1>
        <p className="mt-1 max-w-[70ch] text-dim">What happens on one side shows on the other. All patients are made up.</p>
        <ol className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map(([title, text], i) => (
            <li key={title} aria-current={step === i ? "step" : undefined} className="group flex gap-3 rounded-2xl p-3.5 ring-1 ring-line aria-[current]:bg-white aria-[current]:ring-2 aria-[current]:ring-teal">
              <span className={`grid size-8 shrink-0 place-items-center rounded-full text-[15px] font-bold ${i < step ? "bg-teal text-white" : "bg-soft text-deep"}`}>{i < step ? <svg viewBox="0 0 20 20" className="size-4" role="img" aria-label="Done"><path d="M4 10.5L8.5 15L16 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}</span>
              <div><b>{title}</b><p className="text-[15px] leading-snug text-dim">{text}</p></div>
            </li>
          ))}
        </ol>
        <div role="group" aria-label="Show" className="mt-6 grid grid-cols-2 gap-2 lg:hidden">
          <button aria-pressed={side === "patient"} onClick={() => setSide("patient")} className="btn btn-line aria-pressed:bg-teal aria-pressed:text-white">Patient</button>
          <button aria-pressed={side === "nurse"} onClick={() => setSide("nurse")} className="btn btn-line aria-pressed:bg-teal aria-pressed:text-white">Nurse</button>
        </div>
        <div className="mt-5 flex items-start gap-7">
          <section aria-label="Patient app" className={`mx-auto w-full max-w-[404px] shrink-0 lg:w-[404px] ${side === "patient" ? "" : "max-lg:hidden"}`}>
            <div className="rounded-[46px] bg-navy p-[9px]">
              <iframe key={run} src="/patient" title="Patient app" allow="microphone; autoplay" className="h-[780px] w-full rounded-[38px] bg-white" />
            </div>
          </section>
          <section aria-label="Nurse app" className={`min-w-0 flex-1 ${side === "nurse" ? "" : "max-lg:hidden"}`}>
            <iframe key={run} src="/nurse" title="Nurse app" allow="camera; microphone" className="h-[798px] w-full rounded-3xl bg-white ring-1 ring-line" />
          </section>
        </div>
      </main>
    </div>
  );
}
