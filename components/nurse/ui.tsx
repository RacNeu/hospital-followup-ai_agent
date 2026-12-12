"use client";
import { createContext, useContext, useEffect, useRef } from "react";
import type { Care, Row, RowState } from "@/lib/care";
import { clock, sameDay, DAY } from "@/lib/care";
import type { Lang } from "@/lib/translate";
import type { Patient } from "@/lib/types";

export type Ward = { care: Care; now: number; rows: Row[]; readIn: Lang; open: (patientId: string) => void };
const WardContext = createContext<Ward | null>(null);
export const WardProvider = WardContext.Provider;
export const useWard = () => useContext(WardContext)!;

export const recordNo = (care: Care, p: Patient) => `HW-${1041 + care.patients.findIndex((x) => x.id === p.id)}`;

export const ago = (t: number, now: number) => {
  const m = Math.max(0, Math.round((now - t) / 60_000));
  if (m < 1) return "Just now";
  if (m < 60) return `${m} min ago`;
  return m < 60 * 24 ? `${Math.floor(m / 60)} h ago` : `${Math.floor(m / 1440)} d ago`;
};
export const dayName = (t: number, now: number) =>
  sameDay(t, now) ? "Today" : sameDay(t, now + DAY) ? "Tomorrow" : sameDay(t, now - DAY) ? "Yesterday" : new Date(t).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
export const stamp = (t: number, now: number) => `${dayName(t, now)}, ${clock(t)}`;
export const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(1)}`;

const STATES: Record<RowState, { label: string; tone: string; icon: string }> = {
  urgent: { label: "Urgent", tone: "bg-alert-ink text-white", icon: "M10 5.2V11M10 14.4V14.5" },
  review: { label: "Needs review", tone: "bg-amber-bg text-amber-ink", icon: "M10 3.5L17.5 16.5H2.5ZM10 8.5V11.5M10 14V14.05" },
  booked: { label: "Call booked", tone: "bg-[#E3EDF5] text-[#234E6E]", icon: "M4.5 4L7.5 3.5L9 7L7.2 8.4C8 10.3 9.6 11.9 11.6 12.8L13 11L16.5 12.5L16 15.5C10 16.5 3.5 10 4.5 4Z" },
  waiting: { label: "Not checked in yet", tone: "bg-[#EAEFF1] text-dim", icon: "M10 3A7 7 0 1 0 10 17A7 7 0 1 0 10 3M10 6.5V10L12.5 11.5" },
  settled: { label: "Settled today", tone: "bg-[#E3EDF5] text-[#234E6E]", icon: "M4 10.5L8.2 14.7L16 6" },
  stable: { label: "Stable", tone: "bg-soft text-deep", icon: "M4 10.5L8.2 14.7L16 6" },
};
export const stateLabel = (s: RowState) => STATES[s].label;

/** State is always a word and a shape, never colour alone. */
export function Tag({ state, children }: { state: RowState; children?: React.ReactNode }) {
  const s = STATES[state];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg py-1 pl-2 pr-2.5 text-sm font-semibold ${s.tone}`}>
      <svg viewBox="0 0 20 20" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={s.icon} />
      </svg>
      {children ?? s.label}
    </span>
  );
}

const TINTS = ["bg-[#DCEBE8]", "bg-[#E3EAF4]", "bg-[#F3E9D8]", "bg-[#F4E2DF]", "bg-[#E4EEDC]"];
export function Avatar({ name, className = "size-10 text-[15px]" }: { name: string; className?: string }) {
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("");
  return (
    <span aria-hidden className={`grid shrink-0 place-items-center rounded-full font-semibold ${TINTS[name.length % TINTS.length]} ${className}`}>
      {initials}
    </span>
  );
}

export function Panel({ title, action, children, className = "", id }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string; id?: string }) {
  return (
    <section id={id} aria-label={title} className={`rounded-2xl bg-white p-5 ring-1 ring-line ${className}`}>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold tracking-[-0.01em]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export const field = "min-h-11 w-full rounded-xl bg-white px-3.5 text-[16px] ring-1 ring-inset ring-[#A9BDC2] placeholder:text-dim hover:ring-teal";

/** A side sheet. The browser's own dialog brings focus handling and Escape. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="sheet fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-[560px] overflow-y-auto bg-white p-0 text-navy backdrop:bg-navy/35"
    >
      <div className="min-h-full px-5 pb-10 pt-4 sm:px-7">
        <div className="sticky top-0 z-10 -mx-5 mb-2 flex items-center justify-between gap-4 bg-white px-5 py-2 sm:-mx-7 sm:px-7">
          <p className="text-xl font-bold tracking-[-0.01em]">{title}</p>
          <button onClick={() => ref.current?.close()} className="btn btn-line btn-sm">Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-bg px-4 py-5 text-dim">{children}</p>;
}
