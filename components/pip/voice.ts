"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { LINES, type Line, type PatientLang } from "@/lib/pip/lines";
import { usePref } from "@/lib/store";

const RATE = 24_000;

/** Plays raw 16-bit sound while it is still arriving. Resolves when the last of it has been heard. */
async function playStream(body: ReadableStream<Uint8Array>, ctx: AudioContext, live: () => boolean, onStart: () => void) {
  const reader = body.getReader();
  let at = ctx.currentTime + 0.15;
  let odd: number | null = null; // a sample can be split over two chunks
  let begun = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (!live()) return void reader.cancel();
    if (done) break;
    const all: Uint8Array = odd === null ? value : new Uint8Array([odd, ...value]);
    odd = all.length % 2 ? all[all.length - 1] : null;
    const n = all.length >> 1;
    if (!n) continue;
    const view = new DataView(all.buffer, all.byteOffset, n * 2);
    const buf = ctx.createBuffer(1, n, RATE);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = view.getInt16(i * 2, true) / 32768;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.connect(ctx.destination);
    at = Math.max(at, ctx.currentTime + 0.05);
    src.start(at);
    at += buf.duration;
    if (!begun) {
      begun = true;
      onStart();
    }
  }
  while (live() && ctx.currentTime < at) await new Promise((r) => setTimeout(r, 80));
}

/** The device's own voice, pitched up a little: used only when Pip's own voice cannot be reached. */
const deviceVoice = (text: string, lang: PatientLang, onStart: () => void) =>
  new Promise<void>((done) => {
    if (!("speechSynthesis" in window)) return done();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = { en: "en-US", es: "es-US", tl: "fil-PH" }[lang];
    u.pitch = 1.35;
    u.rate = 0.95;
    u.onstart = onStart;
    u.onend = u.onerror = () => done();
    speechSynthesis.speak(u);
    setTimeout(done, 30_000);
  });

/** Pip's voice. `line` plays a recorded sentence, `say` speaks any text. Both do nothing while the sound is off. */
export function useVoice(lang: PatientLang) {
  const [pref, setPref] = usePref("voice", "on");
  const on = pref === "on";
  const [talking, setTalking] = useState(false);
  const turn = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const ctx = useRef<AudioContext | null>(null);

  const hush = useCallback(() => {
    turn.current++;
    audio.current?.pause();
    ctx.current?.close().catch(() => {});
    ctx.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) speechSynthesis.cancel();
    setTalking(false);
  }, []);
  useEffect(() => hush, [hush]);

  const line = useCallback(
    async (key: Line, as: PatientLang = lang) => {
      hush();
      if (!on) return;
      const mine = turn.current;
      const a = (audio.current = new Audio(`/pip/${as}/${key}.mp3`));
      a.onended = a.onerror = () => mine === turn.current && setTalking(false);
      try {
        await a.play();
        if (mine === turn.current) setTalking(true);
      } catch {} // the browser wants a tap first: the words are on screen anyway
    },
    [hush, lang, on],
  );

  const say = useCallback(
    async (text: string) => {
      hush();
      if (!on) return;
      const recorded = (Object.entries(LINES[lang]) as [Line, string][]).find(([, t]) => t === text);
      if (recorded) return line(recorded[0]);
      const mine = turn.current;
      const live = () => mine === turn.current;
      const c = (ctx.current = new AudioContext()); // made inside the tap that sent the message, so it may play
      const start = () => live() && setTalking(true);
      try {
        await Promise.race([c.resume(), new Promise((r) => setTimeout(r, 500))]);
        if (c.state !== "running") throw new Error("The browser blocked the sound");
        const res = await fetch("/api/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) });
        if (!res.ok || !res.body) throw new Error();
        await playStream(res.body, c, live, start);
      } catch {
        if (live()) await deviceVoice(text, lang, start);
      }
      if (live()) setTalking(false);
    },
    [hush, lang, line, on],
  );

  return { on, toggle: () => (on && hush(), setPref(on ? "off" : "on")), talking, line, say, hush, words: LINES[lang] };
}
