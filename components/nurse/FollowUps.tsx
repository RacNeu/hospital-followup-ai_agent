"use client";
import { useState } from "react";
import { addTask, clock, DAY, finishTask, firstName, midnight, moveTask, NURSE, sameDay, type Task } from "@/lib/care";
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
  const [week, setWeek] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [moving, setMoving] = useState<string | null>(null);

  const start = midnight(midnight(now) - ((new Date(now).getDay() + 6) % 7) * DAY + DAY / 2) + week * 7 * DAY;
  const days = Array.from({ length: 7 }, (_, i) => midnight(start + i * DAY + DAY / 2));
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
        title={`${new Date(days[0]).toLocaleDateString("en-GB", { day: "numeric", month: "long" })} to ${new Date(days[6]).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}`}
        action={
          <div className="flex gap-2">
            <button onClick={() => setWeek(week - 1)} className="btn btn-sm btn-line">Earlier</button>
            <button onClick={() => (setWeek(0), setPicked(null))} disabled={week === 0 && picked === null} className="btn btn-sm btn-line">This week</button>
            <button onClick={() => setWeek(week + 1)} className="btn btn-sm btn-line">Later</button>
          </div>
        }
      >
        <div className="relative -mx-5 overflow-x-auto px-5" tabIndex={0} role="group" aria-label="Week calendar">
          <ol className="grid min-w-[840px] grid-cols-7 gap-px overflow-hidden rounded-xl border border-line bg-line">
            {days.map((d) => {
              const due = care.tasks.filter((t) => sameDay(t.due, d)).sort((a, b) => a.due - b.due);
              const today = sameDay(d, now);
              return (
                <li key={d} className={`flex min-h-[170px] flex-col gap-1.5 p-2 ${picked === d ? "bg-soft" : "bg-white"}`}>
                  <button aria-pressed={picked === d} onClick={() => setPicked(picked === d ? null : d)} className="flex min-h-9 items-center justify-between rounded-lg px-1.5 text-[15px] font-semibold hover:bg-bg">
                    <span><span className="sr-only">Show only </span>{new Date(d).toLocaleDateString("en-GB", { weekday: "short" })}</span>
                    <span className={`grid size-7 place-items-center rounded-full tabular-nums ${today ? "bg-navy text-white" : ""}`}>{new Date(d).getDate()}</span>
                  </button>
                  {due.map((t) => (
                    <button key={t.id} onClick={() => open(t.patientId)} className={`rounded-lg px-2 py-1.5 text-left text-sm leading-snug ${t.done ? "bg-bg text-dim line-through" : KIND[t.kind].tone}`}>
                      <b className="tabular-nums">{clock(t.due)}</b> {t.kind === "visit" ? `${firstName(care.patients.find((p) => p.id === t.patientId)!)}, clinic` : t.title}
                    </button>
                  ))}
                </li>
              );
            })}
          </ol>
        </div>
      </Panel>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_344px]">
        <Panel title={picked === null ? "To do" : `To do, ${dayName(picked, now)}`}>
          {left.length === 0 && <Empty>Nothing planned{picked === null ? "" : " for this day"}.</Empty>}
          {groups.filter(([, g]) => g.length).map(([title, g]) => (
            <section key={title} aria-label={title} className="mt-5 first:mt-0">
              <h3 className={`text-[15px] font-bold ${title === "Overdue" ? "text-alert-ink" : "text-dim"}`}>{title}</h3>
              <ul className="divide-y divide-line">
                {g.map((t) => (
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
