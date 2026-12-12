"use client";
import { useState } from "react";
import { addTask, clock, finishTask, firstName, moveTask, NURSE, sameDay, type Task } from "@/lib/care";
import { book, update } from "@/lib/store";
import { dayName, Empty, field, Panel, Sheet, stamp, useWard } from "./ui";

const KIND: Record<Task["kind"], { label: string; tone: string }> = {
  call: { label: "Call", tone: "bg-[#E3EDF5] text-[#234E6E]" },
  visit: { label: "Visit", tone: "bg-soft text-deep" },
  task: { label: "Task", tone: "bg-amber-bg text-amber-ink" },
};
const inputTime = (t: number) => new Date(t - new Date(t).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function FollowUps() {
  const { care, now, open } = useWard();
  const [view, setView] = useState<"Week" | "Month">("Week");
  const [shown, setShown] = useState<number | null>(null); // a day in the week or month on screen; null follows the clock
  const [picked, setPicked] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [all, setAll] = useState(false);
  const [moving, setMoving] = useState<string | null>(null);

  const month = view === "Month";
  const at = new Date(shown ?? now);
  const first = month ? new Date(at.getFullYear(), at.getMonth(), 1) : at;
  const monday = first.getDate() - ((first.getDay() + 6) % 7);
  const last = new Date(at.getFullYear(), at.getMonth() + 1, 0).getDate();
  const days = Array.from({ length: month ? Math.ceil((1 - monday + last) / 7) * 7 : 7 }, (_, i) => new Date(at.getFullYear(), at.getMonth(), monday + i).getTime());
  const move = (by: 1 | -1) => (setPicked(null), setShown(month ? new Date(at.getFullYear(), at.getMonth() + by, 1).getTime() : new Date(at.getFullYear(), at.getMonth(), at.getDate() + by * 7).getTime()));
  const dueOn = (d: number) => care.tasks.filter((t) => sameDay(t.due, d)).sort((a, b) => a.due - b.due);
  const who = (t: Task) => firstName(care.patients.find((p) => p.id === t.patientId)!);
  const long = (t: number) => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  const name = (id: string) => care.patients.find((p) => p.id === id)!.name;
  const left = care.tasks.filter((t) => !t.done && (t.kind !== "visit" || t.due > now) && (picked === null || sameDay(t.due, picked))).sort((a, b) => a.due - b.due);
  const groups: [string, Task[]][] = [
    ["Overdue", left.filter((t) => t.due < now)],
    ["Today", left.filter((t) => t.due >= now && sameDay(t.due, now))],
    ["Later", left.filter((t) => t.due >= now && !sameDay(t.due, now))],
  ];
  const done = care.tasks.filter((t) => t.done && (picked === null || sameDay(t.done.at, picked))).sort((a, b) => b.done!.at - a.done!.at);

  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.025em]">Follow-ups</h1>
          <p className="mt-1 text-dim">Calls, clinic visits and reminders for your patients.</p>
        </div>
        <button onClick={() => setAdding(true)} className="btn btn-sm">Schedule a follow-up</button>
      </div>

      <Panel
        title={month ? at.toLocaleDateString("en-GB", { month: "long", year: "numeric" }) : `${long(days[0])} to ${long(days[6])}`}
        action={
          <div className="flex flex-wrap gap-2">
            <div role="group" aria-label="Calendar view" className="mr-2 flex rounded-xl bg-bg p-1 ring-1 ring-inset ring-line">
              {(["Week", "Month"] as const).map((v) => (
                <button key={v} aria-pressed={view === v} onClick={() => (setView(v), setShown(picked ?? shown))} className="min-h-8 rounded-lg px-3.5 text-[15px] font-semibold hover:bg-soft aria-pressed:bg-navy aria-pressed:text-white">{v}</button>
              ))}
            </div>
            <button onClick={() => move(-1)} className="btn btn-sm btn-line">Earlier</button>
            <button onClick={() => (setShown(null), setPicked(null))} disabled={shown === null && picked === null} className="btn btn-sm btn-line">Today</button>
            <button onClick={() => move(1)} className="btn btn-sm btn-line">Later</button>
          </div>
        }
      >
        {month ? (
          <div role="group" aria-label="Month calendar">
            <div aria-hidden className="grid grid-cols-7 pb-1.5 text-center text-[15px] font-semibold text-dim">{days.slice(0, 7).map((d) => <span key={d}>{new Date(d).toLocaleDateString("en-GB", { weekday: "short" })}</span>)}</div>
            <ol className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line">
              {days.map((d) => {
                const due = dueOn(d);
                const fits = due.length > 3 ? 2 : 3;
                const other = new Date(d).getMonth() !== at.getMonth();
                return (
                  <li key={d} className={`flex min-w-0 flex-col gap-1 p-1 md:min-h-[122px] md:p-1.5 ${picked === d ? "bg-soft" : other ? "bg-bg" : "bg-white"}`}>
                    <button aria-pressed={picked === d} onClick={() => setPicked(picked === d ? null : d)} className="flex min-h-[52px] flex-col items-center gap-0.5 rounded-lg pt-1 hover:bg-soft md:min-h-8 md:flex-row md:items-center md:pt-0">
                      <span className={`grid size-7 place-items-center rounded-full text-[15px] font-semibold tabular-nums ${sameDay(d, now) ? "bg-navy text-white" : other ? "text-dim" : ""}`}>{new Date(d).getDate()}</span>
                      <span className="sr-only">{new Date(d).toLocaleDateString("en-GB", { month: "long" })}, {new Date(d).toLocaleDateString("en-GB", { weekday: "long" })}</span>
                      {due.length > 0 && <span className="min-w-5 rounded-md bg-teal px-1 text-center text-sm font-semibold leading-5 tabular-nums text-white md:hidden">{due.length}<span className="sr-only"> planned</span></span>}
                    </button>
                    {due.slice(0, fits).map((t) => (
                      <button key={t.id} title={`${clock(t.due)} ${t.title}, ${name(t.patientId)}`} onClick={() => open(t.patientId)} className={`block min-h-6 truncate rounded-md px-1.5 text-left text-sm leading-6 max-md:hidden ${t.done ? "bg-bg text-dim line-through" : KIND[t.kind].tone}`}>
                        <span className="tabular-nums">{clock(t.due)}</span> <b className="font-semibold">{who(t)}</b><span className="sr-only">, {t.title}</span>
                      </button>
                    ))}
                    {due.length > fits && <button onClick={() => setPicked(d)} className="min-h-6 rounded-md px-1.5 text-left text-sm font-semibold text-deep hover:underline max-md:hidden">{due.length - fits} more</button>}
                  </li>
                );
              })}
            </ol>
          </div>
        ) : (
        <div className="relative -mx-5 overflow-x-auto px-5" tabIndex={0} role="group" aria-label="Week calendar">
          <ol className="grid min-w-[840px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line">
            {days.map((d) => {
              const due = dueOn(d);
              const today = sameDay(d, now);
              return (
                <li key={d} className={`flex min-h-[170px] flex-col gap-1.5 p-2 ${picked === d ? "bg-soft" : "bg-white"}`}>
                  <button aria-pressed={picked === d} onClick={() => setPicked(picked === d ? null : d)} className="flex min-h-9 items-center justify-between rounded-lg px-1.5 text-[15px] font-semibold hover:bg-bg">
                    <span><span className="sr-only">Show only </span>{new Date(d).toLocaleDateString("en-GB", { weekday: "short" })}</span>
                    <span className={`grid size-7 place-items-center rounded-full tabular-nums ${today ? "bg-navy text-white" : ""}`}>{new Date(d).getDate()}</span>
                  </button>
                  {due.map((t) => (
                    <button key={t.id} onClick={() => open(t.patientId)} className={`rounded-lg px-2 py-1.5 text-left text-sm leading-snug ${t.done ? "bg-bg text-dim line-through" : KIND[t.kind].tone}`}>
                      <b className="tabular-nums">{clock(t.due)}</b> {t.kind === "visit" ? `${who(t)}, ${/clinic$/i.test(t.title) ? "clinic" : t.title.toLowerCase()}` : t.title}
                    </button>
                  ))}
                </li>
              );
            })}
          </ol>
        </div>
        )}
      </Panel>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_344px]">
        <Panel title={picked === null ? "To do" : `To do, ${dayName(picked, now)}`}>
          {left.length === 0 && <Empty>Nothing planned{picked === null ? "" : " for this day"}.</Empty>}
          {groups.filter(([, g]) => g.length).map(([title, g]) => (
            <section key={title} aria-label={title} className="mt-5 first:mt-0">
              <h3 className={`text-[15px] font-bold ${title === "Overdue" ? "text-alert-ink" : "text-dim"}`}>{title}</h3>
              <ul className="divide-y divide-line">
                {(title === "Later" && !all ? g.slice(0, 6) : g).map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                    <span className={`rounded-lg px-2.5 py-1 text-sm font-semibold ${KIND[t.kind].tone}`}>{KIND[t.kind].label}</span>
                    <div className="mr-auto min-w-[180px]">
                      <p className="font-semibold">{t.title}</p>
                      <p className="text-[15px] text-dim">{name(t.patientId)}, {stamp(t.due, now)}{t.tries ? `, ${t.tries} without answer` : ""}</p>
                    </div>
                    {moving === t.id ? (
                      <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => {
                        e.preventDefault();
                        const due = Date.parse(String(new FormData(e.currentTarget).get("due")));
                        if (!due) return;
                        // the patient is told a new call time, so it goes through the same step as booking one
                        if (t.kind === "call") {
                          update((c) => ({ ...c, tasks: c.tasks.filter((x) => x.id !== t.id) }));
                          book(t.patientId, due);
                        } else update((c) => moveTask(c, t.id, due));
                        setMoving(null);
                      }}>
                        <label className="sr-only" htmlFor={`due-${t.id}`}>New time</label>
                        <input id={`due-${t.id}`} name="due" type="datetime-local" required min={inputTime(now)} defaultValue={inputTime(t.due)} className={`${field} w-[220px]`} />
                        <button className="btn btn-sm">Save</button>
                        <button type="button" onClick={() => setMoving(null)} className="btn btn-sm btn-line">Cancel</button>
                      </form>
                    ) : (
                      <div className="flex gap-2">
                        <button onClick={() => setMoving(t.id)} className="btn btn-sm btn-line">Reschedule</button>
                        {t.kind === "call" ? <button onClick={() => open(t.patientId)} className="btn btn-sm">Record call</button> : t.kind === "task" && <button onClick={() => update((c, n) => finishTask(c, t.id, n))} className="btn btn-sm">Mark done</button>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              {title === "Later" && g.length > 6 && <button onClick={() => setAll(!all)} className="link min-h-11">{all ? "Show fewer" : `Show ${g.length - 6} more`}</button>}
            </section>
          ))}
        </Panel>
        <Panel title="Completed">
          {done.length === 0 ? <Empty>Finished calls and tasks show here.</Empty> : (
            <ul className="divide-y divide-line">{done.map((t) => <li key={t.id} className="py-2.5 first:pt-0"><p className="font-semibold">{t.title}</p><p className="text-[15px] text-dim">{t.done!.outcome}, {stamp(t.done!.at, now)}</p></li>)}</ul>
          )}
        </Panel>
      </div>
      {adding && <Sheet title="Schedule a follow-up" onClose={() => setAdding(false)}><AddForm onDone={() => setAdding(false)} /></Sheet>}
    </div>
  );
}

function AddForm({ onDone }: { onDone: () => void }) {
  const { care, now } = useWard();
  const [kind, setKind] = useState<Task["kind"]>("call");
  const label = "block text-[15px] font-semibold";
  return (
    <form
      className="grid gap-4 pt-2"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const patientId = String(f.get("patient"));
        const due = Date.parse(String(f.get("due")));
        if (kind === "call") book(patientId, due);
        else update((c) => addTask(c, { patientId, kind, title: String(f.get("title")).trim(), due }));
        onDone();
      }}
    >
      <label className={label}>Patient<select name="patient" className={`${field} mt-1 font-normal`}>{care.patients.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label className={label}>Type<select value={kind} onChange={(e) => setKind(e.target.value as Task["kind"])} className={`${field} mt-1 font-normal`}><option value="call">Phone call</option><option value="visit">Clinic visit</option><option value="task">Reminder for the team</option></select></label>
      {kind !== "call" && <label className={label}>{kind === "visit" ? "Where" : "What"}<input name="title" required className={`${field} mt-1 font-normal`} /></label>}
      <label className={label}>When<input name="due" type="datetime-local" required min={inputTime(now)} defaultValue={inputTime(Math.ceil((now + 3_600_000) / 1_800_000) * 1_800_000)} className={`${field} mt-1 font-normal`} /></label>
      <p className="text-[15px] text-dim">{kind === "call" ? "The patient gets a message with the time, in their language." : kind === "visit" ? "The visit shows in the patient’s app." : `Only the care team sees this. Assigned to ${NURSE}.`}</p>
      <button className="btn btn-sm justify-self-start">Schedule</button>
    </form>
  );
}
