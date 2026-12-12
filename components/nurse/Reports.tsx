"use client";
import { DAY, dayOf, midnight, type Care } from "@/lib/care";
import { RiskWeek, riskByDay } from "./charts";
import { Empty, Panel, recordNo, signed, stateLabel, useWard } from "./ui";

/** The reasons behind every alert of the week, most common first. Amounts differ per alert, so they are left out. */
function reasons(care: Care, from: number) {
  const n = new Map<string, number>();
  for (const i of care.items) {
    if (i.at < from) continue;
    for (const r of i.checkIn.risk.reasons) {
      const k = r.startsWith("Weight up") ? "Weight up" : r.startsWith("No reply") ? "No reply" : r.startsWith("Missed water pill") ? "Missed water pill" : r;
      n.set(k, (n.get(k) ?? 0) + 1);
    }
  }
  return [...n].sort((a, b) => b[1] - a[1]);
}
const length = (ms: number) => (ms < 3_600_000 ? `${Math.round(ms / 60_000)} min` : `${(ms / 3_600_000).toFixed(1)} h`);

export function Reports() {
  const { care, now, rows } = useWard();
  const from = midnight(now) - 6 * DAY;
  const week = riskByDay(care, now);
  const expected = care.patients.reduce((n, p) => n + Math.min(7, dayOf(p, now)), 0);
  const answered = new Set(care.items.filter((i) => i.at >= from && (i.via === "form" || i.via === "message")).map((i) => `${i.checkIn.patientId}${i.checkIn.day}`)).size;
  const alerts = care.items.filter((i) => i.at >= from && i.checkIn.risk.level !== "green");
  const settled = alerts.filter((i) => i.closed).map((i) => i.closed!.at - i.at).sort((a, b) => a - b);
  const calls = care.tasks.filter((t) => t.kind === "call" && t.done && t.done.at >= from).length;
  const why = reasons(care, from);
  const most = why[0]?.[1] ?? 1;

  function download() {
    const cell = (v: string | number) => `"${String(v).replaceAll('"', '""').replace(/^([=+@-])/, "'$1")}"`; // a cell that starts with = would run as a formula
    const lines = [
      ["Record", "Patient", "Status", "Weight (kg)", "Since discharge (kg)", "Open alerts", "Reasons"],
      ...rows.map((r) => [recordNo(care, r.patient), r.patient.name, stateLabel(r.state), r.kg.toFixed(1), signed(r.change), r.open.length, r.reasons.join("; ")]),
    ].map((l) => l.map(cell).join(","));
    const url = URL.createObjectURL(new Blob(["﻿" + lines.join("\r\n")], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `homeward-${new Date(now).toISOString().slice(0, 10)}.csv` });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.025em]">Reports</h1>
          <p className="mt-1 text-dim">The last 7 days, counted from this ward’s record. The patients are made up, so these are not study results.</p>
        </div>
        <button onClick={download} className="btn btn-sm btn-line">Download patient list (CSV)</button>
      </div>
      <dl className="grid gap-px overflow-hidden rounded-2xl bg-line ring-1 ring-line sm:grid-cols-2 xl:grid-cols-4">
        {([
          ["Check-ins answered", `${answered} of ${expected}`],
          ["Alerts raised", String(alerts.length)],
          ["Typical time to settle an alert", settled.length ? length(settled[Math.floor((settled.length - 1) / 2)]) : "None settled yet"],
          ["Calls completed", String(calls)],
        ] as const).map(([k, v]) => (
          <div key={k} className="flex flex-col-reverse justify-end bg-white px-5 py-4"><dt className="text-[15px] text-dim">{k}</dt><dd className="text-[28px] font-extrabold leading-tight tabular-nums">{v}</dd></div>
        ))}
      </dl>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Patients by risk level, per day"><RiskWeek care={care} now={now} /></Panel>
        <Panel title="Why alerts were raised">
          {why.length === 0 ? <Empty>No alerts in the last 7 days.</Empty> : (
            <ul className="grid gap-3.5">
              {why.map(([r, n]) => (
                <li key={r}>
                  <p className="flex justify-between gap-4"><span>{r}</span><b className="tabular-nums">{n}</b></p>
                  <div aria-hidden className="mt-1 h-3"><div className="h-full rounded-r-[4px] bg-teal" style={{ width: `${(n / most) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 text-[15px] text-dim">One alert can have more than one reason. {week.at(-1)!.red + week.at(-1)!.amber} of today’s patients had at least one.</p>
        </Panel>
      </div>
    </div>
  );
}
