"use client";
import { useEffect } from "react";
import { deliver, fromPhone, getTg, report, setTg, useTg, type Tg } from "@/lib/store";
import { UNREADABLE } from "@/lib/seed";
import type { Patient } from "@/lib/types";

const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
const patientOf = (id: string) => (JSON.parse(localStorage.getItem("homeward-care-v1") ?? "null") as { patients: Patient[] } | null)?.patients.find((p) => p.id === id);

// shortcut: reloading the page while a voice message is being read loses it; a server-side store would keep it
async function hear(to: Tg, p: Patient, id: number) {
  let text = "";
  try {
    const res = await post("/api/telegram/voice", { link: to.link, id, language: p.language });
    if (res.ok) text = (await res.json()).text;
  } catch {}
  if (text) fromPhone(p, text, true);
  else deliver(p.id, UNREADABLE[p.language] ?? UNREADABLE.en);
}

/** Reads what the linked phone sent, every few seconds, while the nurse app is open. */
export function useTelegram() {
  const link = useTg()?.link;
  useEffect(() => {
    if (!link) return;
    let live = true;
    let fails = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const to = getTg();
      const p = to && patientOf(to.patientId);
      if (to && p) {
        try {
          const res = await post("/api/telegram/poll", { link, after: to.after });
          const data = (await res.json()) as { messages: { text: string; voiceId?: number }[]; after: number };
          if (!live) return;
          if (res.status === 403) {
            setTg(null);
            return report("The Telegram link has expired. Connect the phone again from the patient's record.");
          }
          if (!res.ok) throw new Error();
          fails = 0;
          if (data.messages.length) {
            setTg({ ...to, after: data.after });
            for (const m of data.messages) if (m.voiceId) hear(to, p, m.voiceId);
            if (data.messages.some((m) => !m.text && !m.voiceId)) deliver(p.id, UNREADABLE[p.language] ?? UNREADABLE.en);
            // people split one answer over several messages; read what arrived together as one reply
            const said = data.messages.filter((m) => m.text).map((m) => m.text);
            if (said.length) fromPhone(p, said.join("\n"));
          }
        } catch {
          if (live && ++fails === 3) report("Telegram is not answering. Trying again in the background.");
        }
      }
      timer = setTimeout(poll, 2500);
    };
    poll();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [link]);
}
