"use client";
import { useLayoutEffect, useRef, useState } from "react";
import { Mark } from "@/components/Brand";
import { Pip, useStill } from "@/components/pip/Pip";
import { because } from "@/lib/care";
import { assessRisk } from "@/lib/rules";
import { EMPTY_ANSWERS, seedPatients } from "@/lib/seed";
import type { Answers } from "@/lib/types";

type View = "home" | "check" | "sent" | "booked" | "urgent";
type Level = "red" | "amber" | "wait" | "green";
type Row = { id: string; name: string; why: string; level: Level; at?: string };

const YESTERDAY = 68.7;
const maria = seedPatients[0];
const SIGNS: [string, Partial<Answers>][] = [
  ["Short of breath lying down", { breathlessLyingDown: true }],
  ["Ankles more swollen", { ankleSwelling: "worse" }],
  ["Missed my water pill", { missedMeds: ["furosemide"] }],
  ["Chest pain", { chestPain: true }],
];
const NONE = "None of these";
const OTHERS: Row[] = [
  { id: "lito", name: "Lito Santos", why: "No reply to today’s check-in", level: "amber", at: "9:00" },
  { id: "rosa", name: "Rosa Lim", why: "Medicine question to answer", level: "amber", at: "8:52" },
  { id: "john", name: "John Davis", why: "No symptoms, weight steady", level: "green", at: "8:30" },
  { id: "amir", name: "Amir Hassan", why: "All medicines taken", level: "green", at: "8:14" },
];
const ORDER: Record<Level, number> = { red: 0, amber: 1, wait: 2, green: 3 };
const TAG: Record<Level, [string, string]> = {
  red: ["Urgent", "bg-alert-ink text-white"],
  amber: ["Needs review", "bg-amber-bg text-amber-ink"],
  wait: ["Waiting", "bg-[#EAEFF1] text-dim"],
  green: ["Stable", "bg-soft text-deep"],
};

/** A small working sample of both apps: one check-in, judged by the real rules, seen by the patient and by the nurse. */
export function BothSides() {
  const [view, setView] = useState<View>("home");
  const [kg, setKg] = useState(YESTERDAY);
  const [picks, setPicks] = useState<string[]>([]);
  const [row, setRow] = useState<Row>({ id: "maria", name: "María García", why: "Today’s check-in not done yet", level: "wait" });
  const [booked, setBooked] = useState(false);
  const [filter, setFilter] = useState<"All" | "Urgent" | "Needs review">("All");

  const restart = () => {
    setView("home");
    setKg(YESTERDAY);
    setPicks([]);
    setBooked(false);
    setRow({ id: "maria", name: "María García", why: "Today’s check-in not done yet", level: "wait" });
  };
  const toggle = (o: string) => setPicks((p) => (o === NONE ? (p.includes(NONE) ? [] : [NONE]) : p.includes(o) ? p.filter((x) => x !== o) : [...p.filter((x) => x !== NONE), o]));
  function send() {
    const answers = Object.assign({ ...EMPTY_ANSWERS, weightKg: kg }, ...SIGNS.filter(([o]) => picks.includes(o)).map(([, a]) => a)) as Answers;
    const risk = assessRisk(maria, answers, YESTERDAY);
    setRow((r) => ({ ...r, level: risk.level, why: because(risk.reasons) || "No symptoms, weight steady", at: "Just now" }));
    setBooked(false);
    setView(risk.emergency ? "urgent" : "sent");
  }

  return (
    <div className="grid items-start gap-9 lg:grid-cols-[344px_minmax(0,1fr)]">
      <section aria-label="María’s phone" className="relative mx-auto h-[700px] w-full max-w-[344px] overflow-hidden rounded-[48px] border-[10px] border-[#12222C] bg-linear-to-b from-white from-30% to-[#E3F2EE] shadow-[0_30px_50px_-30px_#17384a88]">
        <div key={view} className={`arrive absolute inset-0 flex flex-col px-[22px] pb-[22px] pt-[30px] text-lg ${view === "urgent" ? "bg-white" : ""}`}>
          {view === "home" && (
            <>
              <H>Good morning, María</H>
              <p className="mt-2 text-dim">Ready for today’s check-in? It takes about a minute.</p>
              <Pip move="wave" className="mx-auto mb-2.5 mt-8 w-[234px]" />
              <Big onClick={() => setView("check")}>Start check-in</Big>
            </>
          )}
          {view === "check" && (
            <>
              <H>How are you today?</H>
              <div className="my-4 flex items-center justify-between rounded-[18px] bg-white p-2.5 ring-[1.5px] ring-line">
                <Step onClick={() => setKg((k) => Math.round((k - 0.1) * 10) / 10)} label="Less">−</Step>
                <output className="text-[27px] font-extrabold tabular-nums">{kg.toFixed(1)} kg</output>
                <Step onClick={() => setKg((k) => Math.round((k + 0.1) * 10) / 10)} label="More">+</Step>
              </div>
              <p className="mb-2.5 text-dim">Choose all that apply</p>
              {[...SIGNS.map(([o]) => o), NONE].map((o) => (
                <button key={o} role="checkbox" aria-checked={picks.includes(o)} onClick={() => toggle(o)} className="group mb-2 flex min-h-[54px] w-full items-center gap-3.5 rounded-2xl bg-white px-4 py-2 text-left font-semibold leading-snug ring-[1.5px] ring-line aria-checked:bg-soft aria-checked:ring-2 aria-checked:ring-teal">
                  <span className="grid size-6 shrink-0 place-items-center rounded-lg ring-2 ring-inset ring-[#7E9AA5] group-aria-checked:bg-teal group-aria-checked:ring-0">
                    <svg viewBox="0 0 20 20" className="size-4 text-white opacity-0 group-aria-checked:opacity-100" aria-hidden><path d="M4 10.5L8.5 15L16 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </span>
                  {o}
                </button>
              ))}
              <Big onClick={send} disabled={picks.length === 0}>Send to my nurse</Big>
            </>
          )}
          {(view === "sent" || view === "booked") && (
            <>
              <H>{view === "booked" ? "Ana will call you today at 14:30" : row.level === "green" ? "Check-in done. Thank you, María." : "Thank you for telling us, María."}</H>
              <p className="mt-2 text-dim">{view === "booked" ? "Keep your phone close. You don’t need to do anything else." : row.level === "green" ? "Your nurse can see today’s answers." : "Your nurse has your answers and will look at them."}</p>
              <Pip move={view === "sent" && row.level === "green" ? "celebrate" : "comfort"} className="mx-auto mb-1.5 mt-6 w-[190px]" />
              <p className="mt-4 rounded-2xl bg-white px-4 py-3.5 text-[17px] leading-snug ring-[1.5px] ring-line">
                Chest pain, or hard to breathe while resting? <b>Call 911 now.</b>
              </p>
              <Big line onClick={restart}>Start over</Big>
            </>
          )}
          {view === "urgent" && (
            <>
              <H className="text-alert-ink">You may need help now</H>
              <p className="mt-4 text-xl">Call 911, or go to the nearest emergency department.</p>
              <p className="mt-4 text-xl">Your care team has been alerted.</p>
              <Big onClick={restart} className="bg-alert-ink hover:bg-[#8F2626]">Start over (sample only)</Big>
            </>
          )}
        </div>
      </section>

      <Desk
        people={[row, ...OTHERS]}
        booked={booked}
        filter={filter}
        onFilter={setFilter}
        onBook={() => {
          setBooked(true);
          if (view !== "urgent") setView("booked");
        }}
      />
    </div>
  );
}

const H = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <h3 className={`text-[29px] font-extrabold leading-[1.12] tracking-[-0.02em] ${className}`}>{children}</h3>;
const Big = ({ line, className = "", ...p }: React.ComponentProps<"button"> & { line?: boolean }) => <button {...p} className={`btn mt-auto min-h-[58px] w-full rounded-[29px] text-[19px] ${line ? "btn-line" : ""} ${className}`} />;
const Step = ({ label, ...p }: React.ComponentProps<"button"> & { label: string }) => <button {...p} aria-label={label} className="size-[52px] rounded-[14px] bg-soft text-[26px] font-bold hover:bg-[#D3E8E3]" />;

function Desk({ people, booked, filter, onFilter, onBook }: { people: Row[]; booked: boolean; filter: string; onFilter: (f: "All" | "Urgent" | "Needs review") => void; onBook: () => void }) {
  const list = useRef<HTMLUListElement>(null);
  const was = useRef(new Map<string, number>());
  const still = useStill();
  const off = (p: Row) => p.id === "maria" && booked;
  const rank = (p: Row) => (off(p) ? 2.5 : ORDER[p.level]);
  const count = (l: Level) => people.filter((p) => p.level === l && !off(p)).length;
  const shown = people.filter((p) => filter === "All" || (TAG[p.level][0] === filter && !off(p))).sort((a, b) => rank(a) - rank(b));

  // a patient who becomes urgent is seen moving to the top
  useLayoutEffect(() => {
    for (const li of list.current!.children as HTMLCollectionOf<HTMLElement>) {
      const top = li.offsetTop;
      const from = was.current.get(li.dataset.id!);
      if (!still && from !== undefined && from !== top) li.animate([{ transform: `translateY(${from - top}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.32,.72,0,1)" });
      was.current.set(li.dataset.id!, top);
    }
  });

  return (
    <section aria-label="Nurse’s screen" className="grid overflow-hidden rounded-[22px] bg-white shadow-[0_30px_50px_-34px_#17384a88] ring-1 ring-line lg:min-h-[700px] lg:grid-cols-[188px_minmax(0,1fr)]">
      <div className="hidden bg-navy px-3.5 py-[22px] text-[#C6DAE0] lg:block">
        <p className="flex items-center gap-2.5 px-2 pb-[22px] text-lg font-extrabold tracking-tight text-white"><Mark className="h-6 w-[26px]" /> Homeward</p>
        <ul className="text-[15px] font-semibold">
          {["Dashboard", "Patients", "Monitoring", "Follow-ups", "Reports"].map((n, i) => (
            <li key={n} className={`rounded-xl px-3 py-[11px] ${i === 0 ? "bg-teal text-white" : ""}`}>{n}</li>
          ))}
        </ul>
      </div>
      <div className="px-3.5 py-5 sm:px-7 sm:py-[26px]">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h3 className="text-[27px] font-extrabold tracking-[-0.02em]">Good morning, Ana</h3>
          <p className="text-[15px] text-dim">Day shift, 7:00 to 15:00</p>
        </div>
        <dl className="mb-[26px] mt-5 grid grid-cols-4 rounded-2xl bg-bg">
          {([["Patients", people.length], ["Urgent", count("red")], ["Needs review", count("amber")], ["Stable", count("green")]] as const).map(([k, n]) => (
            <div key={k} className="flex flex-col-reverse justify-end border-line px-3 py-3.5 not-first:border-l sm:px-[18px]">
              <dt className="text-sm text-dim sm:text-[15px]">{k}</dt>
              <dd className={`text-[25px] font-extrabold leading-tight tabular-nums sm:text-[30px] ${k === "Urgent" && n ? "text-alert-ink" : ""}`}>{n}</dd>
            </div>
          ))}
        </dl>
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
          <h4 className="text-[19px] font-bold">Priority queue</h4>
          <div className="flex gap-1.5">
            {(["All", "Urgent", "Needs review"] as const).map((f) => (
              <button key={f} aria-pressed={filter === f} onClick={() => onFilter(f)} className="min-h-10 rounded-full bg-soft px-3.5 text-[15px] font-semibold hover:bg-[#D3E8E3] aria-pressed:bg-navy aria-pressed:text-white">{f}</button>
            ))}
          </div>
        </div>
        <ul ref={list} aria-live="polite" className="relative grid gap-1">
          {shown.map((p) => (
            <li key={p.id} data-id={p.id} className={`grid min-h-[74px] grid-cols-[minmax(0,1fr)_auto] items-center gap-3.5 rounded-2xl p-3.5 sm:grid-cols-[minmax(0,1fr)_auto_auto] ${p.level === "red" && !off(p) ? "bg-alert-bg" : ""}`}>
              <div>
                <b className="block">{p.name}</b>
                <span className={`text-[15px] ${p.level === "red" && !off(p) ? "text-[#743030]" : "text-dim"}`}>{p.why}{p.at && `. ${p.at}`}</span>
              </div>
              <span className={`whitespace-nowrap rounded-xl px-[11px] py-1 text-sm font-bold ${off(p) ? "bg-soft text-deep" : TAG[p.level][1]}`}>{off(p) ? "Call at 14:30" : TAG[p.level][0]}</span>
              {p.id === "maria" && p.level === "red" && !booked && <button onClick={onBook} className="btn btn-sm max-sm:col-span-2">Book a call</button>}
            </li>
          ))}
          {shown.length === 0 && <li className="p-3.5 text-dim">Nobody here right now.</li>}
        </ul>
      </div>
    </section>
  );
}
