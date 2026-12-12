"use client";
import { useEffect, useRef, useState } from "react";
import { DAY, midnight, type Care } from "@/lib/care";
import type { WeightPoint } from "@/lib/trend";
import { signed } from "./ui";

// Marks carry the colour, words carry the meaning. Checked for colour-blind readers against white.
export const RISK = { red: "#C64545", amber: "#C4841A", green: "#1F9A8F" } as const;
const INK = "#4C6572";
const GRID = "#E3EBEB";

function useWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width));
    ro.observe(ref.current!);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/** A tiny line for tables: direction at a glance, the number stands beside it. */
export function Spark({ points, over }: { points: WeightPoint[]; over: boolean }) {
  const W = 72, H = 24;
  const last = points.slice(-7);
  if (last.length < 2) return <span className="inline-block w-[72px]" />;
  const kg = last.map((p) => p.kg);
  const lo = Math.min(...kg), span = Math.max(1, Math.max(...kg) - lo);
  const x = (i: number) => 4 + (i / (last.length - 1)) * (W - 8), y = (v: number) => H - 5 - ((v - lo) / span) * (H - 10);
  return (
    <svg width={W} height={H} aria-hidden className="shrink-0">
      <polyline points={last.map((p, i) => `${x(i)},${y(p.kg)}`).join(" ")} fill="none" stroke={over ? RISK.red : "#5F8C93"} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(last.length - 1)} cy={y(kg.at(-1)!)} r={3.5} fill={over ? RISK.red : "#5F8C93"} />
    </svg>
  );
}

/** Weight since discharge, with the line where the care team wants a call. */
export function WeightChart({ points, baseline, dateOf }: { points: WeightPoint[]; baseline: number; dateOf: (day: number) => string }) {
  const [ref, w] = useWidth();
  const [at, setAt] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const H = 232, L = 44, R = 20, T = 18, B = 30;
  const limit = baseline + 2;
  const kg = points.map((p) => p.kg);
  const lo = Math.floor(Math.min(...kg, baseline) - 0.6), hi = Math.ceil(Math.max(...kg, limit) + 0.4);
  const maxDay = Math.max(points.at(-1)!.day, 1);
  const x = (d: number) => L + (d / maxDay) * (w - L - R), y = (v: number) => T + ((hi - v) / (hi - lo)) * (H - T - B);
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((_, i, a) => a.length < 7 || i % 2 === 0);
  const last = points.at(-1)!;
  const shown = at === null ? null : points[at];
  const pick = (px: number) => setAt(points.reduce((best, p, i) => (Math.abs(x(p.day) - px) < Math.abs(x(points[best].day) - px) ? i : best), 0));

  if (points.length < 2) return <p className="rounded-xl bg-bg px-4 py-5 text-dim">No weight since discharge yet.</p>;
  return (
    <div>
      {table ? (
        <table className="w-full max-w-sm text-left tabular-nums">
          <thead className="text-[15px] text-dim"><tr><th className="py-1.5 font-semibold">Day</th><th className="font-semibold">Weight</th><th className="font-semibold">Since discharge</th></tr></thead>
          <tbody>{points.map((p) => <tr key={p.day} className="border-t border-line"><td className="py-1.5">{p.day === 0 ? "Discharge" : dateOf(p.day)}</td><td>{p.kg.toFixed(1)} kg</td><td>{signed(p.kg - baseline)} kg</td></tr>)}</tbody>
        </table>
      ) : (
        <div
          ref={ref}
          role="group"
          tabIndex={0}
          aria-label={`Weight chart. Latest ${last.kg.toFixed(1)} kg, ${signed(last.kg - baseline)} kg since discharge. Use the arrow keys to read each day.`}
          className="relative h-[232px] rounded-xl"
          onPointerMove={(e) => pick(e.clientX - e.currentTarget.getBoundingClientRect().left)}
          onPointerLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={(e) => {
            const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
            if (!d) return;
            e.preventDefault();
            setAt((i) => Math.min(points.length - 1, Math.max(0, (i ?? points.length) + d)));
          }}
        >
          {w > 0 && (
            <svg width={w} height={H} aria-hidden className="block">
              {ticks.map((t) => (
                <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} stroke={GRID} /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={13} fill={INK}>{t}</text></g>
              ))}
              {[...new Set([0, Math.round(maxDay / 2), maxDay])].map((d) => (
                <text key={d} x={x(d)} y={H - 8} fontSize={13} fill={INK} textAnchor={d === 0 ? "start" : d === maxDay ? "end" : "middle"}>{d === 0 ? "Discharge" : dateOf(d)}</text>
              ))}
              <line x1={L} x2={w - R} y1={y(limit)} y2={y(limit)} stroke={INK} strokeWidth={1.5} strokeDasharray="6 4" />
              <text x={L + 4} y={y(limit) - 7} fontSize={13} fill={INK}>Call at {limit.toFixed(1)} kg, 2 kg over discharge</text>
              {shown && <line x1={x(shown.day)} x2={x(shown.day)} y1={T} y2={H - B} stroke={INK} strokeOpacity={0.35} />}
              <polyline points={points.map((p) => `${x(p.day)},${y(p.kg)}`).join(" ")} fill="none" stroke="#367F83" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
              {points.map((p, i) => <circle key={p.day} cx={x(p.day)} cy={y(p.kg)} r={i === at || p === last ? 5.5 : 4} fill={p.kg >= limit - 0.001 ? RISK.red : "#367F83"} stroke="#fff" strokeWidth={2} />)}
              {!shown && <text x={x(last.day) - 10} y={y(last.kg) + (last.kg < points.at(-2)!.kg ? 22 : -12)} stroke="#fff" strokeWidth={5} paintOrder="stroke" textAnchor="end" fontSize={15} fontWeight={700} fill="#17384A">{last.kg.toFixed(1)} kg</text>}
            </svg>
          )}
          {shown && (
            <div role="status" className="pointer-events-none absolute top-0 whitespace-nowrap rounded-lg bg-navy px-3 py-1.5 text-[15px] text-white" style={x(shown.day) > w / 2 ? { right: w - x(shown.day) + 10 } : { left: x(shown.day) + 10 }}>
              <b className="tabular-nums">{shown.kg.toFixed(1)} kg</b> {shown.day === 0 ? "at discharge" : `${dateOf(shown.day)}, ${signed(shown.kg - baseline)} since discharge`}
            </div>
          )}
        </div>
      )}
      <button onClick={() => setTable((t) => !t)} className="link mt-1 min-h-9 text-[15px]">{table ? "Show as chart" : "Show as table"}</button>
    </div>
  );
}

const LEVELS = [["red", "Urgent"], ["amber", "Needs review"], ["green", "Nothing to act on"]] as const;
/** Each patient counts once a day, at the worst level the rules gave them that day. */
export function riskByDay(care: Care, now: number, days = 7) {
  return Array.from({ length: days }, (_, n) => {
    const start = midnight(now) - (days - 1 - n) * DAY;
    const worst = new Map<string, "red" | "amber" | "green">();
    for (const i of care.items) {
      if (midnight(i.at) !== midnight(start)) continue;
      const l = i.checkIn.risk.level, had = worst.get(i.checkIn.patientId);
      if (!had || l === "red" || (l === "amber" && had === "green")) worst.set(i.checkIn.patientId, l);
    }
    const count = (l: string) => [...worst.values()].filter((v) => v === l).length;
    return { start, red: count("red"), amber: count("amber"), green: count("green") };
  });
}

export function RiskWeek({ care, now }: { care: Care; now: number }) {
  const data = riskByDay(care, now);
  const [at, setAt] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const top = Math.max(4, ...data.map((d) => d.red + d.amber + d.green));
  const name = (t: number, long = false) => new Date(t).toLocaleDateString("en-GB", long ? { weekday: "long", day: "numeric", month: "short" } : { weekday: "short" });
  const px = (n: number) => `${(n / top) * 132}px`;
  return (
    <div>
      <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-[15px] text-dim">
        {LEVELS.map(([l, label]) => <li key={l} className="flex items-center gap-2"><span className="size-3 rounded-[3px]" style={{ background: RISK[l] }} aria-hidden />{label}</li>)}
      </ul>
      {table ? (
        <table className="w-full text-left tabular-nums">
          <thead className="text-[15px] text-dim"><tr><th className="py-1 font-semibold">Day</th>{LEVELS.map(([, l]) => <th key={l} className="font-semibold">{l}</th>)}</tr></thead>
          <tbody>{data.map((d) => <tr key={d.start} className="border-t border-line"><td className="py-1">{name(d.start, true)}</td><td>{d.red}</td><td>{d.amber}</td><td>{d.green}</td></tr>)}</tbody>
        </table>
      ) : (
        <div className="relative mb-7 grid h-[146px] grid-cols-7 items-end border-b border-[#A9BDC2]" onPointerLeave={() => setAt(null)}>
          {data.map((d, i) => (
            <button key={d.start} onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} className="relative flex h-full flex-col items-center justify-end gap-0.5 rounded-t-lg hover:bg-bg">
              {(["red", "amber", "green"] as const).filter((l) => d[l]).map((l, k) => <span key={l} className={`w-6 ${k === 0 ? "rounded-t-[4px]" : ""}`} style={{ height: px(d[l]), background: RISK[l] }} />)}
              <span className="absolute -bottom-6 text-[14px] text-dim">{i === 6 ? "Today" : name(d.start)}<span className="sr-only">: {d.red} urgent, {d.amber} needs review, {d.green} with nothing to act on</span></span>
            </button>
          ))}
          {at !== null && (
            <div className="pointer-events-none absolute -top-9 z-10 whitespace-nowrap rounded-lg bg-navy px-3 py-1.5 text-[14px] text-white" style={at > 3 ? { right: `${((6 - at) / 7) * 100}%` } : { left: `${(at / 7) * 100}%` }}>
              {data[at].red} urgent, {data[at].amber} to review, {data[at].green} with nothing to act on
            </div>
          )}
        </div>
      )}
      <button onClick={() => setTable((t) => !t)} className="link mt-1.5 min-h-9 text-[15px]">{table ? "Show as chart" : "Show as table"}</button>
    </div>
  );
}
