"use client";
import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Pip, useStill } from "@/components/pip/Pip";
import { because, clock, DAY, firstName, helloAt, sameDay, type Row } from "@/lib/care";
import { RiskWeek, Spark } from "./charts";
import { weightSeries } from "@/lib/trend";
import { activity, briefing, shiftOf } from "./brief";
import { HelloButton } from "./Hello";
import { ago, Avatar, dayName, Empty, Panel, recordNo, signed, Tag, useWard } from "./ui";

const FILTERS = {
  All: (r: Row) => r.state !== "stable" && r.state !== "settled",
  Urgent: (r: Row) => r.state === "urgent",
  "Needs review": (r: Row) => r.state === "review",
  Pending: (r: Row) => r.state === "booked" || r.state === "waiting",
  Resolved: (r: Row) => r.state === "settled",
} as const;
type Filter = keyof typeof FILTERS;

export function Dashboard() {
  const { care, now, rows, open } = useWard();
  const [filter, setFilter] = useState<Filter>("All");
  const n = (f: (r: Row) => boolean) => rows.filter(f).length;
  const shift = shiftOf(now);
  const brief = briefing(rows, now);
  const shown = rows.filter(FILTERS[filter]);
  const checked = n((r) => r.checkedInToday);
  const today = care.tasks.filter((t) => sameDay(t.due, now) || (t.due < now && !t.done && t.kind !== "visit")).sort((a, b) => a.due - b.due);
  const calls = today.filter((t) => t.kind === "call");

  return (
    <div className="grid gap-5">
      <section aria-label="Your shift" className="flex items-end justify-between gap-6 overflow-hidden rounded-2xl bg-linear-to-r from-white to-[#DDEEEA] pl-5 ring-1 ring-line sm:pl-7">
        <div className="py-6">
          <h1 className="text-[28px] font-extrabold tracking-[-0.025em] sm:text-[32px]">{shift.hello}, Ana</h1>
          <p className="mt-0.5 text-dim">{new Date(now).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}. {shift.name}</p>
          <p className="mt-4 max-w-[46em] text-pretty text-lg">{brief.text}</p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {brief.first && <button onClick={() => open(brief.first!.patient.id)} className="btn btn-sm">Start with {firstName(brief.first.patient)}</button>}
            <HelloButton />
          </div>
        </div>
        <Pip glasses move="idle" className="-mb-4 w-[118px] shrink-0 self-end sm:mr-6 sm:w-[176px]" />
      </section>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-3 lg:grid-cols-6">
        {([
          ["Patients", rows.length, ""],
          ["Urgent", n(FILTERS.Urgent), "text-alert-ink"],
          ["Needs review", n(FILTERS["Needs review"]), "text-amber-ink"],
          ["Pending", n(FILTERS.Pending), ""],
          ["Settled today", n(FILTERS.Resolved), ""],
          ["Stable", n((r) => r.state === "stable"), ""],
        ] as const).map(([k, v, tone]) => (
          <div key={k} className="flex flex-col-reverse justify-end bg-white px-5 py-3.5">
            <dt className="text-[15px] text-dim">{k}</dt>
            <dd className={`text-[30px] font-extrabold leading-tight tabular-nums ${v ? tone : ""}`}>{v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid items-start gap-5 min-[1440px]:grid-cols-[minmax(0,1fr)_344px]">
        <Panel
          title="Priority queue"
          action={
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter the queue">
              {(Object.keys(FILTERS) as Filter[]).map((f) => (
                <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)} className="min-h-10 rounded-xl bg-bg px-3.5 text-[15px] font-semibold transition-colors duration-150 hover:bg-soft aria-pressed:bg-navy aria-pressed:text-white">
                  {f} <span className="tabular-nums">{n(FILTERS[f])}</span>
                </button>
              ))}
            </div>
          }
        >
          {shown.length === 0 ? <Empty>{filter === "Resolved" ? "Nothing settled yet today." : filter === "All" ? "Every patient is settled for today." : "Nobody here right now."}</Empty> : <Queue rows={shown} />}
        </Panel>

        <div className="grid gap-5 sm:grid-cols-2 min-[1440px]:grid-cols-1">
          <Panel title="Today’s schedule" action={<Link href="/nurse/follow-ups" className="link text-[15px]">All follow-ups</Link>}>
            {today.length === 0 ? <Empty>No calls or visits today.</Empty> : (
              <ol className="grid gap-1">
                {today.map((t) => {
                  const p = care.patients.find((x) => x.id === t.patientId)!;
                  return (
                    <li key={t.id}>
                      <button onClick={() => open(p.id)} className="grid w-full grid-cols-[52px_minmax(0,1fr)] gap-3 rounded-xl px-2 py-2 text-left hover:bg-bg">
                        <span className={`font-bold tabular-nums ${t.done ? "text-dim" : t.due < now ? "text-amber-ink" : ""}`}>{clock(t.due)}</span>
                        <span><span className={`block font-semibold ${t.done ? "text-dim line-through" : ""}`}>{t.title}</span><span className="text-[15px] text-dim">{t.done ? t.done.outcome : t.tries ? `No answer yet, ${t.tries} ${t.tries === 1 ? "try" : "tries"}` : p.name}</span></span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>
          <Panel title="Follow-up progress">
            <Meter label="Checked in today" value={checked} of={rows.length} />
            <Meter label="Calls made" value={calls.filter((t) => t.done).length} of={calls.length} />
            <Meter label="Alerts settled today" value={n(FILTERS.Resolved)} of={n((r) => r.state === "settled" || r.state === "urgent" || r.state === "review" || r.state === "booked")} />
          </Panel>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Risk level, last 7 days"><RiskWeek care={care} now={now} /></Panel>
        <Panel title="Recent activity">
          <ul className="divide-y divide-line">
            {activity(care, now).slice(0, 6).map((a) => (
              <li key={a.key} className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0">
                <span><Link href={`/nurse/patients/${a.patient.id}`} className="font-semibold hover:underline">{a.patient.name}</Link> <span className="text-dim">{a.what}</span></span>
                <span className="shrink-0 text-[15px] text-dim">{now - a.at < DAY ? ago(a.at, now) : dayName(a.at, now)}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}

function Meter({ label, value, of }: { label: string; value: number; of: number }) {
  return (
    <div className="mb-4 last:mb-0">
      <p className="flex justify-between text-[15px]"><span>{label}</span><b className="tabular-nums">{value} of {of}</b></p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[#DCE8E7]" aria-hidden><div className="h-full origin-left rounded-full bg-teal transition-transform duration-300" style={{ transform: `scaleX(${of ? value / of : 0})` }} /></div>
    </div>
  );
}

function Queue({ rows }: { rows: Row[] }) {
  const { care, now, open } = useWard();
  const list = useRef<HTMLUListElement>(null);
  const was = useRef(new Map<string, number>());
  const still = useStill();
  // a patient whose state changes is seen moving to their new place
  useLayoutEffect(() => {
    for (const li of list.current!.children as HTMLCollectionOf<HTMLElement>) {
      const from = was.current.get(li.dataset.id!);
      if (!still && from !== undefined && from !== li.offsetTop) li.animate([{ transform: `translateY(${from - li.offsetTop}px)` }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(.32,.72,0,1)" });
      was.current.set(li.dataset.id!, li.offsetTop);
    }
  });
  return (
    <ul ref={list} className="relative -mx-2 grid gap-1">
      {rows.map((r) => {
        const p = r.patient;
        const at = r.open[0]?.at;
        const asked = helloAt(care, p.id, now);
        const points = weightSeries(p, care.items.map((i) => i.checkIn));
        const todo = r.state === "urgent" ? "Book a call" : r.state === "review" ? "Review" : r.state === "booked" ? "Record call" : "Open";
        return (
          <li key={p.id} data-id={p.id} className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2 rounded-xl px-3 py-3 md:grid-cols-[auto_minmax(0,1fr)_146px_166px_118px] ${r.state === "urgent" ? "bg-alert-bg" : "bg-white"}`}>
            <Avatar name={p.name} />
            <div className="min-w-0 max-md:col-span-2">
              <p><Link href={`/nurse/patients/${p.id}`} className="font-bold hover:underline">{p.name}</Link> <span className="text-sm text-dim">{recordNo(care, p)}</span></p>
              <p className="text-[15px] leading-snug">{because(r.reasons) || (r.state !== "waiting" ? "Nothing to act on" : asked ? `Message sent at ${clock(asked)}, no answer yet` : "No check-in yet today")}</p>
              {at && <p className="text-sm text-dim">{ago(at, now)}</p>}
            </div>
            <div className="flex items-center gap-2.5 max-md:col-start-2">
              <Spark points={points} over={r.change >= 2} />
              <p className="text-[15px] leading-tight tabular-nums"><b>{r.kg.toFixed(1)}</b> kg<span className="block text-sm text-dim">{signed(r.change)}</span></p>
            </div>
            <div className="max-md:col-start-2 md:justify-self-start"><Tag state={r.state}>{r.state === "booked" && r.call ? `Call at ${clock(r.call.due)}` : undefined}</Tag></div>
            <button onClick={() => open(p.id)} className={`btn btn-sm max-md:col-start-2 max-md:justify-self-start ${r.state === "urgent" ? "" : "btn-line"}`}>{todo}<span className="sr-only">: {p.name}</span></button>
          </li>
        );
      })}
    </ul>
  );
}
