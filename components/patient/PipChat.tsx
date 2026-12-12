"use client";
import { useEffect, useRef, useState } from "react";
import { Pip } from "@/components/pip/Pip";
import { firstName } from "@/lib/care";
import type { Move } from "@/lib/pip/moves";
import { COMPANION_GREETING } from "@/lib/seed";
import { talkToPip, type PipReply } from "@/lib/store";
import { MicIcon, useMe, useMic } from "./ui";

/** Talk with Pip by voice or text. Pip answers aloud; anything medical also goes to the nurse. */
export function PipChat() {
  const { p, care, t, lang, voice } = useMe();
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<PipReply | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const mic = useMic(p.language, (heard) => send(heard, true));
  const chat = care.companion[p.id] ?? [];

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [chat.length, busy]);

  async function send(text: string, spoken = false) {
    if (!text.trim() || busy) return;
    setDraft("");
    setBusy(true);
    setLast(null);
    voice.hush();
    const r = await talkToPip(p, text.trim(), spoken);
    setBusy(false);
    setLast(r);
    // the fixed safety texts are read, never performed
    if (r.flag !== "crisis" && r.flag !== "emergency") voice.say(r.reply);
  }

  const move: Move = mic.state === "on" || draft ? "listen" : busy || mic.state === "busy" ? "think" : voice.talking ? "talk" : last?.flag === "distress" || last?.flag === "clinical" ? "comfort" : "idle";
  const status = mic.state === "on" ? `${t.listening} ${mic.secs}` : mic.state === "busy" ? t.hearing : busy ? t.thinking : mic.error === "blocked" ? t.micBlocked : mic.error === "empty" ? t.micEmpty : last?.toNurse ? t.passedOn : "";

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <h1 className="sr-only">{t.chatWith}</h1>
      <div className="sticky top-0 z-10 grid justify-items-center bg-linear-to-b from-[#F3FAF8] from-80% to-transparent pb-5 pt-1">
        <Pip move={move} className="w-[136px]" />
        <p role="status" className="min-h-7 font-semibold text-deep">{status}</p>
      </div>
      <ol className="grid flex-1 content-start gap-3 px-5 pb-4">
        <Say who="pip">{(COMPANION_GREETING[lang] ?? COMPANION_GREETING.en)(firstName(p))}</Say>
        {chat.map((m, i) => <Say key={i} who={m.from === "patient" ? "me" : m.from === "system" ? "safety" : "pip"}>{m.text}</Say>)}
      </ol>
      {!chat.length && !busy && (
        <div className="flex flex-wrap gap-2 px-5 pb-2">
          {t.chatIdeas.map((s) => <button key={s} onClick={() => send(s)} className="min-h-12 rounded-full bg-white px-4 text-[17px] font-semibold ring-1 ring-line hover:bg-soft">{s}</button>)}
        </div>
      )}
      <div className="sticky bottom-[77px] bg-linear-to-t from-[#E6F4F0] from-85% to-transparent px-5 pb-4 pt-6">
        <form onSubmit={(e) => (e.preventDefault(), send(draft))} className="flex items-center gap-2.5">
          <input aria-label={t.chatPlaceholder} placeholder={t.chatPlaceholder} value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} autoComplete="off" className="min-h-[60px] min-w-0 flex-1 rounded-full bg-white px-5 text-[19px] ring-2 ring-line placeholder:text-dim focus:outline-none focus:ring-teal" />
          {draft.trim() ? (
            <button disabled={busy} className="btn min-h-[60px] rounded-full">{t.sendMessage}</button>
          ) : (
            <button type="button" disabled={busy || mic.state === "busy"} onClick={() => (voice.hush(), mic.state === "on" ? mic.stop() : mic.start())} aria-label={mic.state === "on" ? t.stop : t.speak} className={`btn size-[60px] rounded-full p-0 ${mic.state === "on" ? "bg-navy" : ""}`}><MicIcon stop={mic.state === "on"} /></button>
          )}
        </form>
      </div>
      <div ref={end} />
    </div>
  );
}

const Say = ({ who, children }: { who: "pip" | "me" | "safety"; children: React.ReactNode }) => (
  <li className={`max-w-[88%] whitespace-pre-line rounded-3xl px-5 py-3.5 leading-snug ${who === "me" ? "justify-self-end rounded-br-lg bg-teal text-white" : who === "safety" ? "bg-alert-bg font-semibold ring-2 ring-alert-ink" : "rounded-bl-lg bg-white ring-1 ring-line"}`}>{children}</li>
);
