"use client";
import Link from "next/link";
import { useState } from "react";
import { StateMark } from "./StateMark";

type State = "red" | "amber" | "green";
type Cell = { kg: string | null; state: State; notes: string[] };
type Row = { bed: string; name: string; who: string; cells: Record<number, Cell> };

// Synthetic demo patients: the same scripted week the live demo plays.
const ROWS: Row[] = [
  {
    bed: "HF-12",
    name: "María García",
    who: "74, Spanish",
    cells: {
      1: { kg: "68.3", state: "green", notes: ["A little tired"] },
      2: { kg: "68.7", state: "green", notes: ["Up 0.4 kg"] },
      3: {
        kg: "70.0",
        state: "red",
        notes: ["Up 1.3 kg since yesterday", "Short of breath lying down", "Ankles more swollen", "Missed water pill"],
      },
      4: { kg: "69.2", state: "green", notes: ["Down 0.8 kg after the nurse call"] },
    },
  },
  {
    bed: "HF-07",
    name: "John Davis",
    who: "66, English",
    cells: {
      1: { kg: "92.1", state: "green", notes: ["Feeling OK"] },
      2: { kg: "91.8", state: "green", notes: ["Steady"] },
      3: { kg: "91.9", state: "green", notes: ["Steady"] },
      4: { kg: "92.0", state: "red", notes: ["Chest pain", "Call 911 message shown at once"] },
    },
  },
  {
    bed: "HF-03",
    name: "Lito Santos",
    who: "71, Tagalog",
    cells: {
      1: { kg: "61.6", state: "green", notes: ["Slept well"] },
      2: { kg: "61.7", state: "amber", notes: ["Asked about ibuprofen", "FDA label checked"] },
      3: { kg: null, state: "amber", notes: ["No reply today"] },
      4: { kg: "61.5", state: "green", notes: ["Back in touch"] },
    },
  },
];

const PRINTOUT: Record<number, string[]> = {
  1: ["Check-ins sent in Spanish, English and Tagalog", "Three replies read, weights logged", "Replies drafted, waiting for a nurse"],
  2: ["Lito asked about ibuprofen: FDA label looked up and cited", "Draft reply in Tagalog, waiting for a nurse"],
  3: [
    "María replied in Spanish: 70.0 kg read from her words",
    "Rules: up 1.3 kg in a day and 2.0 kg since discharge, so red",
    "Lito did not reply: silence flagged amber",
  ],
  4: ["John reported chest pain: the fixed call 911 message went out at once", "Nurse alerted with the reason"],
};

const LAST = 4;
const TEXT: Record<State, string> = { red: "text-mred", amber: "text-mamber", green: "text-chalk" };
const LABEL: Record<State, string> = { red: "call today", amber: "watch", green: "on track" };

export function Board() {
  const [day, setDay] = useState(3);
  // first paint shows the whole board; only María's red circle draws. After a click, the chosen day redraws.
  const [intro, setIntro] = useState(true);
  const cols = `repeat(${day}, minmax(0, 1.5fr)) repeat(${7 - day}, minmax(0, 0.55fr))`;

  return (
    <div className="border-y border-tape bg-glass md:rounded-[10px] md:border">
      {/* rail: the week as a numbered sequence, and the control that drives the board */}
      <div className="grid grid-cols-[minmax(0,1fr)] border-b border-tape md:grid-cols-[13rem_minmax(0,1fr)]">
        <p className="hidden items-center px-5 font-code text-sm text-chalk-dim md:flex">Day after discharge</p>
        <div
          className="grid grid-cols-7 md:grid-cols-[var(--cols)]"
          style={{ "--cols": cols } as React.CSSProperties}
          role="group"
          aria-label="Show the board on day"
        >
          {[1, 2, 3, 4, 5, 6, 7].map((d) => (
            <button
              key={d}
              onClick={() => {
                setIntro(false);
                setDay(d);
              }}
              disabled={d > LAST}
              aria-pressed={d === day}
              aria-label={d > LAST ? `Day ${d}, not reached in the demo yet` : `Day ${d}`}
              className={`relative h-12 border-l border-tape font-marker text-2xl transition-colors duration-150 first:border-l-0 md:first:border-l ${
                d === day
                  ? "bg-chalk text-glass"
                  : d > LAST
                    ? "text-ghost"
                    : "text-chalk-dim hover:bg-panel-2 hover:text-chalk"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      {ROWS.map((r) => (
        <div key={r.bed} className="grid grid-cols-[minmax(0,1fr)] border-b border-tape md:grid-cols-[13rem_minmax(0,1fr)]">
          <div className="flex items-baseline justify-between gap-3 px-5 pt-4 md:block md:py-4">
            <p className="text-lg font-bold leading-tight">{r.name}</p>
            <p className="shrink-0 text-sm text-chalk-dim">
              <span className="font-code">{r.bed}</span> {r.who}
            </p>
          </div>
          <div
            className="grid grid-cols-2 md:grid-cols-[var(--cols)]"
            style={{ "--cols": cols } as React.CSSProperties}
          >
            {[1, 2, 3, 4, 5, 6, 7].map((d) => {
              const c = d <= day ? r.cells[d] : undefined;
              const current = d === day;
              // phones show yesterday and today only
              const visible = d === day || d === day - 1 ? "" : "max-md:hidden";
              return (
                <div
                  key={d}
                  className={`relative min-h-32 border-l border-tape px-3 py-3 ${visible} ${current ? "bg-panel" : ""} ${d === day - 1 ? "max-md:border-l-0" : ""}`}
                >
                  {c && (
                    <CellMarks cell={c} current={current} animate={!intro && current} key={current ? `now-${day}` : "past"} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}

      <div className="grid md:grid-cols-[13rem_minmax(0,1fr)]">
        <p className="px-5 pt-4 font-code text-sm text-chalk-dim md:py-4">Agent log, day {Math.min(day, LAST)}</p>
        <ul key={day} className="space-y-1 px-5 pb-5 md:border-l md:border-tape md:py-4" aria-live="polite">
          {(PRINTOUT[day] ?? []).map((line, i) => (
            <li key={line} className={`${intro ? "" : "ink"} text-[15px] text-chalk-dim`} style={{ animationDelay: `${300 + i * 140}ms` }}>
              <span className="mr-2 text-ghost" aria-hidden>
                &gt;
              </span>
              {line}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CellMarks({ cell, current, animate }: { cell: Cell; current: boolean; animate: boolean }) {
  const tone = current ? TEXT[cell.state] : "text-chalk-dim";
  const at = (ms: number) => ({ animationDelay: `${ms}ms` });
  const ink = animate ? "ink" : "";
  return (
    <div className={current ? "" : "opacity-70"}>
      <p className="sr-only">{LABEL[cell.state]}</p>
      <div className={`flex items-center gap-2 ${tone}`}>
        {/* the big circle is the red shape on today's cell */}
        {!(current && cell.state === "red") && <StateMark state={cell.state} style={at(0)} animate={animate} />}
        <span className={`${ink} relative font-marker text-[28px] leading-none ${current && cell.state === "red" ? "ml-2" : ""}`} style={at(120)}>
          {cell.kg ?? "?"}
          {current && cell.state === "red" && <Circle style={at(animate ? 650 : 500)} />}
        </span>
      </div>
      <ul className="mt-2 space-y-0.5">
        {cell.notes.map((n, i) => (
          <li
            key={n}
            className={`${ink} text-[13px] leading-snug ${current && cell.state !== "green" ? "text-chalk" : "text-chalk-dim"}`}
            style={at(260 + i * 90)}
          >
            {n}
          </li>
        ))}
      </ul>
      {current && cell.kg === null && <Dashed />}
    </div>
  );
}

function Circle({ style }: { style: React.CSSProperties }) {
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className="pointer-events-none absolute -left-3 -top-2.5 h-[calc(100%+1.25rem)] w-[calc(100%+1.5rem)] text-mred"
      aria-hidden
    >
      <path
        className="mark"
        style={{ ...style, animationDuration: "1100ms" }}
        pathLength={1}
        d="M55 4 C83 3 98 22 97 50 C96 81 74 97 46 96 C17 95 3 76 4 47 C5 21 25 6 62 8"
        fill="none"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function Dashed() {
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0.5 size-[calc(100%-0.25rem)] text-mamber" aria-hidden>
      <rect x="1" y="1" width="98" height="98" rx="4" fill="none" stroke="currentColor" strokeWidth={2} strokeDasharray="6 6" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function DemoPlate({ className = "", id }: { className?: string; id?: string }) {
  return (
    <Link
      id={id}
      href="/demo"
      className={`group inline-flex items-center gap-3 rounded-md bg-chalk px-5 py-3 text-[17px] font-bold text-glass shadow-[0_10px_24px_-12px_rgba(233,236,232,0.45)] transition-[transform,background-color] duration-150 hover:bg-white active:scale-[0.97] ${className}`}
    >
      Open the live demo
      <svg viewBox="0 0 20 20" className="size-4 transition-transform duration-150 group-hover:translate-x-1" aria-hidden>
        <path d="M3 10 H16 M11 4 L17 10 L11 16" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </Link>
  );
}
