"use client";
import { useEffect, useRef, useState } from "react";
import type { ChatMsg, Patient } from "@/lib/types";

const WHO: Record<ChatMsg["from"], string> = {
  agent: "Homeward",
  nurse: "Care team",
  system: "Urgent",
  patient: "",
};

export function PhonePanel({
  patient,
  messages,
  busy,
  onSend,
}: {
  patient: Patient;
  messages: ChatMsg[];
  busy: boolean;
  onSend: (text: string) => void;
}) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  return (
    <div className="mx-auto flex h-[640px] w-full max-w-[360px] flex-col rounded-[2.5rem] border-[10px] border-ink bg-white shadow-[0_24px_48px_-24px_rgba(29,42,51,0.5)]">
      <div className="border-b border-line px-5 pt-5 pb-3">
        <p className="text-lg font-bold">{patient.name}</p>
        <p className="text-sm text-muted">Messages from your heart-failure care team</p>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
        {messages.length === 0 && (
          <p className="pt-10 text-center text-muted">No messages yet. Advance to day 1 to send the first check-in.</p>
        )}
        {messages.map((m, i) =>
          m.from === "patient" ? (
            <p key={i} className="ml-10 rounded-2xl rounded-br-sm bg-care px-4 py-2.5 text-[17px] leading-snug text-white">
              {m.text}
            </p>
          ) : (
            <div
              key={i}
              className={`mr-8 rounded-2xl rounded-bl-sm px-4 py-2.5 text-[17px] leading-snug ${
                m.from === "system" ? "bg-red text-white" : "bg-linen"
              }`}
            >
              <p className={`mb-0.5 text-xs font-bold ${m.from === "system" ? "text-white/85" : "text-muted"}`}>
                {WHO[m.from]} · day {m.day}
              </p>
              {m.text}
            </div>
          ),
        )}
        {busy && <p className="text-sm text-muted">Sending to your care team…</p>}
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
        <input
          id="reply"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Reply as ${patient.name.split(" ")[0]}`}
          className="min-w-0 flex-1 rounded-full border border-line px-4 py-2 text-[16px]"
        />
        <button type="submit" disabled={busy || !text.trim()} className="rounded-full bg-care px-4 font-bold text-white disabled:opacity-40">
          Send
        </button>
      </form>
    </div>
  );
}
