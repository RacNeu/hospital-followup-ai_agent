"use client";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { Pip, useStill } from "@/components/pip/Pip";
import type { useVoice } from "@/components/pip/voice";
import type { Care } from "@/lib/care";
import type { PatientLang } from "@/lib/pip/lines";
import type { Move } from "@/lib/pip/moves";
import type { Text } from "@/lib/pip/text";
import type { Patient } from "@/lib/types";

export type Tab = "home" | "progress" | "pip" | "messages" | "plan";
export type Me = { p: Patient; care: Care; now: number; lang: PatientLang; t: Text; voice: ReturnType<typeof useVoice>; go: (tab: Tab) => void };
const MeContext = createContext<Me | null>(null);
export const MeProvider = MeContext.Provider;
export const useMe = () => useContext(MeContext)!;
export const LOCALE: Record<PatientLang, string> = { en: "en-GB", es: "es", tl: "fil" };

export const H1 = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <h1 className={`text-[clamp(30px,8.4vw,40px)] font-extrabold leading-[1.1] tracking-[-0.025em] ${className}`}>{children}</h1>;
export const Big = ({ line, className = "", ...p }: React.ComponentProps<"button"> & { line?: boolean }) => <button {...p} className={`btn min-h-[64px] w-full rounded-[32px] px-6 text-[21px] ${line ? "btn-line" : ""} ${className}`} />;
export const Card = ({ className = "", ...p }: React.ComponentProps<"section">) => <section {...p} className={`rounded-3xl bg-white p-5 ring-1 ring-line ${className}`} />;

/** What Pip says, always written out too. */
export const Bubble = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => (
  <p aria-live="polite" className={`relative rounded-3xl bg-white px-5 py-3.5 font-semibold leading-snug ring-1 ring-line after:absolute after:-bottom-[9px] after:left-1/2 after:size-4 after:-translate-x-1/2 after:rotate-45 after:border-b after:border-r after:border-line after:bg-white ${className}`}>{children}</p>
);

/** Pip runs in from the side, then settles into `then`. */
export function RunIn({ then, className = "" }: { then: Move; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const still = useStill();
  const [arrived, setArrived] = useState(false);
  useEffect(() => {
    if (still) return;
    const el = box.current!;
    const from = -(el.getBoundingClientRect().right + 20);
    const a = el.animate([{ transform: `translateX(${from}px)` }, { transform: "none" }], { duration: Math.min(1400, 400 + Math.abs(from) * 1.6), easing: "linear" });
    a.onfinish = () => setArrived(true);
    return () => a.cancel();
  }, [still]);
  return <div ref={box} className={className}><Pip move={arrived || still ? then : "run"} /></div>;
}

type Mic = { state: "idle" | "on" | "busy"; secs: number; error: "blocked" | "empty" | null };
/** Records the patient and gives back their words as text. */
export function useMic(language: string, onText: (text: string) => void) {
  const [mic, setMic] = useState<Mic>({ state: "idle", secs: 0, error: null });
  const rec = useRef<MediaRecorder | null>(null);
  const live = useRef(true);
  const give = useRef(onText);
  useEffect(() => {
    give.current = onText;
  });
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    };
  }, []);
  async function start() {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return setMic({ state: "idle", secs: 0, error: "blocked" });
    }
    const mr = (rec.current = new MediaRecorder(stream));
    const chunks: Blob[] = [];
    const began = Date.now();
    const tick = setInterval(() => {
      const secs = Math.floor((Date.now() - began) / 1000);
      setMic((m) => ({ ...m, secs }));
      if (secs >= 90 && mr.state === "recording") mr.stop(); // keeps uploads small
    }, 250);
    mr.ondataavailable = (e) => chunks.push(e.data);
    mr.onstop = async () => {
      clearInterval(tick);
      stream.getTracks().forEach((t) => t.stop());
      if (!live.current) return;
      setMic({ state: "busy", secs: 0, error: null });
      let text = "";
      try {
        const form = new FormData();
        form.append("audio", new Blob(chunks, { type: mr.mimeType }), "reply.webm");
        form.append("language", language);
        const res = await fetch("/api/transcribe", { method: "POST", body: form });
        if (res.ok) text = (await res.json()).text;
      } catch {}
      if (!live.current) return;
      setMic({ state: "idle", secs: 0, error: text ? null : "empty" });
      if (text) give.current(text);
    };
    mr.start();
    setMic({ state: "on", secs: 0, error: null });
  }
  return { ...mic, start, stop: () => rec.current?.state === "recording" && rec.current.stop() };
}
export type MicHandle = ReturnType<typeof useMic>;

export const MicIcon = ({ stop = false }: { stop?: boolean }) => (
  <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {stop ? <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /> : <path d="M12 3A3 3 0 0 0 9 6V11A3 3 0 0 0 15 11V6A3 3 0 0 0 12 3ZM5.5 11A6.5 6.5 0 0 0 18.5 11M12 17.5V21" />}
  </svg>
);
