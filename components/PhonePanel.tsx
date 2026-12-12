"use client";
import { useEffect, useRef, useState } from "react";
import { LANGS, type Lang } from "@/lib/translate";
import type { ChatMsg, Patient } from "@/lib/types";
import { Translated } from "./Translated";

const WHO: Record<ChatMsg["from"], string> = {
  agent: "Homeward",
  nurse: "Care team",
  system: "Urgent",
  patient: "",
};

export function PhonePanel({
  patient,
  mode,
  onMode,
  messages,
  intro,
  busy,
  readIn,
  onSend,
}: {
  patient: Patient;
  mode: "care" | "companion";
  onMode: (m: "care" | "companion") => void;
  messages: ChatMsg[];
  intro?: string;
  busy: boolean;
  readIn: Lang;
  onSend: (text: string, voice?: boolean) => void;
}) {
  const [text, setText] = useState("");
  const [showTranslation, setShowTranslation] = useState(false);
  const foreign = patient.language !== readIn;
  const translated = (t: string, light = false) =>
    showTranslation && foreign ? (
      <Translated
        text={t}
        from={patient.language}
        to={readIn}
        className={`mt-2 border-t pt-2 text-[15px] ${light ? "border-white/30" : "border-ink/15"}`}
        noteClass={light ? "text-white" : "text-muted"}
        warnClass={light ? "text-white" : "text-red"}
      />
    ) : null;
  const [rec, setRec] = useState<"idle" | "recording" | "transcribing">("idle");
  const [secs, setSecs] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  async function startRecording() {
    setVoiceError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const started = Date.now();
      const tick = setInterval(() => {
        const s = Math.floor((Date.now() - started) / 1000);
        setSecs(s);
        if (s >= 90) mr.stop(); // keep uploads small
      }, 250);
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = async () => {
        clearInterval(tick);
        stream.getTracks().forEach((t) => t.stop());
        setRec("transcribing");
        try {
          const form = new FormData();
          form.append("audio", new Blob(chunks, { type: mr.mimeType }), "reply.webm");
          form.append("language", patient.language);
          const res = await fetch("/api/transcribe", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
          if (data.text) onSend(data.text, true);
          else setVoiceError("We didn't catch any words. Try again, a little closer to the phone.");
        } catch (e) {
          setVoiceError(e instanceof Error ? e.message : "Could not send the voice message.");
        } finally {
          setRec("idle");
        }
      };
      recorder.current = mr;
      mr.start();
      setSecs(0);
      setRec("recording");
    } catch (e) {
      setVoiceError(e instanceof Error ? `Microphone unavailable: ${e.message}` : "Microphone unavailable.");
    }
  }
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <div className="paper mx-auto flex h-[min(760px,calc(100svh-14.5rem))] min-h-[500px] w-full max-w-[360px] flex-col rounded-[2.5rem] border-[10px] border-panel-2 bg-white text-ink shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)]">
      <div className="border-b border-line px-5 pt-5 pb-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-lg font-bold">{patient.name}</p>
          {foreign && (
            <button
              type="button"
              aria-pressed={showTranslation}
              onClick={() => setShowTranslation((v) => !v)}
              className="-mr-1 rounded-full px-2 py-1 text-sm font-bold text-care underline-offset-2 hover:underline"
            >
              {showTranslation ? "Original only" : `Show ${LANGS[readIn]}`}
            </button>
          )}
        </div>
        <div className="mt-2 grid grid-cols-2 rounded-full bg-linen p-1 text-sm font-bold" role="tablist" aria-label="Conversation">
          {(["care", "companion"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => onMode(m)}
              className={`rounded-full py-1.5 transition-colors duration-150 ${mode === m ? "bg-white shadow-[0_1px_2px_rgba(29,42,51,0.12)]" : "text-muted hover:bg-white/60 hover:text-ink"}`}
            >
              {m === "care" ? "Care team" : "Companion"}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" tabIndex={0} role="log" aria-label="Messages" aria-live="polite">
        {intro && (
          <div className="mr-8 rounded-2xl rounded-bl-sm bg-linen px-4 py-2.5 text-[17px] leading-snug">
            <p className="mb-0.5 text-xs font-bold text-muted">Companion · AI</p>
            {intro}
            {translated(intro)}
          </div>
        )}
        {messages.length === 0 && !intro && (
          <p className="pt-10 text-center text-muted">No messages yet. Advance to day 1 to send the first check-in.</p>
        )}
        {messages.map((m, i) =>
          m.from === "patient" ? (
            <div key={i} className="ml-10 rounded-2xl rounded-br-sm bg-care px-4 py-2.5 text-[17px] leading-snug text-white">
              {m.voice && (
                <span className="mb-0.5 flex items-center gap-1 text-xs font-bold text-white/80">
                  <MicIcon className="size-3.5" /> Voice message
                </span>
              )}
              {m.text}
              {translated(m.text, true)}
            </div>
          ) : (
            <div
              key={i}
              className={`mr-8 rounded-2xl rounded-bl-sm px-4 py-2.5 text-[17px] leading-snug ${
                m.from === "system" ? "bg-red text-white" : "bg-linen"
              }`}
            >
              <p className={`mb-0.5 text-xs font-bold ${m.from === "system" ? "text-white" : "text-muted"}`}>
                {mode === "companion" && m.from === "agent" ? "Companion · AI" : `${WHO[m.from]} · day ${m.day}`}
              </p>
              {m.text}
              {translated(m.text, m.from === "system")}
            </div>
          ),
        )}
        {busy && <p className="text-sm text-muted">{mode === "care" ? "Sending to your care team…" : "Companion is typing…"}</p>}
        {rec === "transcribing" && <p className="text-sm text-muted">Turning your voice message into text…</p>}
        {voiceError && <p className="text-sm text-red">{voiceError}</p>}
        <div ref={end} />
      </div>

      <form
        className="flex gap-2 border-t border-line p-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim() || busy) return;
          onSend(text.trim());
          setText("");
        }}
      >
        <label htmlFor="reply" className="sr-only">
          Reply as {patient.name}
        </label>
        {rec === "recording" ? (
          <p className="flex min-w-0 flex-1 items-center gap-2 px-2 font-bold tabular-nums" role="status">
            <span className="size-2.5 rounded-full bg-red" aria-hidden /> Recording {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
          </p>
        ) : (
        <input
          id="reply"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Reply as ${patient.name.split(" ")[0]}`}
          className="min-w-0 flex-1 rounded-full border border-line px-4 py-2 text-[16px]"
        />
        )}
        <button
          type="button"
          onClick={() => (rec === "recording" ? recorder.current?.stop() : startRecording())}
          disabled={busy || rec === "transcribing"}
          aria-label={rec === "recording" ? "Stop and send voice message" : "Record a voice reply"}
          className={`grid size-11 shrink-0 place-items-center rounded-full transition-transform duration-100 active:scale-[0.96] disabled:opacity-40 ${
            rec === "recording" ? "bg-red text-white" : "border border-line text-ink hover:border-ink hover:bg-linen"
          }`}
        >
          {rec === "recording" ? <span className="size-3.5 rounded-sm bg-white" /> : <MicIcon className="size-5" />}
        </button>
        <button type="submit" disabled={busy || !text.trim()} className="rounded-full bg-care px-4 font-bold text-white disabled:opacity-40">
          Send
        </button>
      </form>
    </div>
  );
}

function MicIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className={className} aria-hidden>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}
