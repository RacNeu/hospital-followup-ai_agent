"use client";
import { useState } from "react";
import Link from "next/link";
import { Mark, Scene } from "@/components/Brand";
import { Pip } from "@/components/pip/Pip";
import { useVoice } from "@/components/pip/voice";
import { isOpen } from "@/lib/care";
import { LINES, type PatientLang } from "@/lib/pip/lines";
import { TEXT } from "@/lib/pip/text";
import { speakLanguage, useCare, useNow, usePref } from "@/lib/store";
import { CheckIn } from "./CheckIn";
import { Home } from "./Home";
import { LANGS, Messages, Plan, Progress } from "./Pages";
import { PipChat } from "./PipChat";
import { Big, MeProvider, type Tab } from "./ui";

const ICONS: Record<Exclude<Tab, "pip">, string> = {
  home: "M4 11L12 4.5L20 11V19.5H14.5V14H9.5V19.5H4Z",
  progress: "M12 20.5V10M12 13C12 8.5 8.5 6.5 4.5 6.5C4.5 10.5 7.5 13 12 13ZM12 10C12 6 15 3.5 19.5 3.5C19.5 8 16.5 10 12 10Z",
  messages: "M4 5.5H20V16.5H11L6.5 20V16.5H4Z",
  plan: "M6 3.5H18V20.5H6ZM9 8H15M9 12H15M9 16H12.5",
};

export function PatientApp() {
  const care = useCare();
  const now = useNow();
  const [meId] = usePref("me", "maria");
  const p = care?.patients.find((x) => x.id === meId) ?? care?.patients[0];
  const lang = (p && p.language in LINES ? p.language : "en") as PatientLang;
  const [welcomed, setWelcomed] = usePref(`welcomed-${p?.id}`, "");
  const [seenUrgent, setSeenUrgent] = usePref(`urgent-${p?.id}`, "");
  const voice = useVoice(lang);
  const [tab, setTab] = useState<Tab>("home");
  const [checking, setChecking] = useState(false);
  const [fresh, setFresh] = useState(false);
  const [reread, setReread] = useState(false);
  const t = TEXT[lang];

  if (!care || !p || !now) return <div className="grid min-h-dvh place-items-center text-lg text-dim" role="status">…</div>;
  const go = (to: Tab) => {
    setTab(to);
    setFresh(false);
    if (to !== tab) voice.hush();
    window.scrollTo(0, 0);
  };

  // An open emergency covers everything else, whichever way it was raised. Plain, fixed, without Pip.
  const urgent = care.items.filter((i) => i.checkIn.patientId === p.id && isOpen(i) && i.checkIn.risk.emergency).at(-1);
  if (urgent && (seenUrgent !== urgent.key || reread)) {
    return (
      <main lang={lang} className="mx-auto flex min-h-dvh max-w-[560px] flex-col bg-white px-6 pb-8 pt-12">
        <div role="alert">
          <h1 className="text-[40px] font-extrabold leading-[1.08] tracking-[-0.025em] text-alert-ink">{t.urgentTitle}</h1>
          <p className="mt-6 text-[25px] font-semibold leading-snug">{urgent.checkIn.draftReply}</p>
        </div>
        <Big line className="mt-auto" onClick={() => (setSeenUrgent(urgent.key), setReread(false), setChecking(false), setFresh(false), setTab("home"))}>{t.urgentClose}</Big>
      </main>
    );
  }

  if (!welcomed) {
    return (
      <main className="relative min-h-dvh overflow-hidden bg-linear-to-b from-white to-[#DCEFEB]">
        <Scene className="absolute inset-0 size-full" />
        <div className="relative mx-auto flex min-h-dvh max-w-[480px] flex-col px-6 pb-9 pt-10 text-center text-[19px]">
          <h1 className="text-[34px] font-extrabold leading-[1.1] tracking-[-0.025em]">{LINES[lang].hello}</h1>
          <p className="mt-3 text-dim">{t.pickLanguage}</p>
          <Pip move="wave" className="mx-auto my-6 w-[230px]" />
          <div className="mt-auto grid gap-3">
            {(Object.keys(LANGS) as PatientLang[]).map((l) => (
              <Big key={l} lang={l} line={l !== lang} onClick={() => (speakLanguage(p.id, l), setWelcomed("1"), voice.line("hello", l))}>{LANGS[l]}</Big>
            ))}
          </div>
          <p className="mt-4 rounded-2xl bg-white/85 px-4 py-2.5 text-[17px]">{t.aiNote}</p>
        </div>
      </main>
    );
  }

  return (
    <MeProvider value={{ p, care, now, lang, t, voice, go }}>
      <div lang={lang} className="min-h-dvh bg-linear-to-b from-[#FAFDFC] to-[#E0F1ED] text-[19px]">
        {checking ? (
          <main className="mx-auto max-w-[560px]">
            <CheckIn onClose={() => setChecking(false)} onSent={() => (setChecking(false), setFresh(true), setTab("home"), window.scrollTo(0, 0))} />
          </main>
        ) : (
          <div className="mx-auto flex min-h-dvh max-w-[560px] flex-col">
            <header className="flex items-center justify-between px-5 pt-4">
              <Link href="/" target="_top" className="flex items-center gap-2 rounded-lg text-[19px] font-extrabold tracking-tight"><Mark /> Homeward</Link>
              <button onClick={voice.toggle} aria-pressed={voice.on} aria-label={t.sound} className="grid size-12 place-items-center rounded-full bg-white ring-1 ring-line hover:bg-soft">
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={voice.on ? "M4 9.5V14.5H8L13 19V5L8 9.5ZM16.5 9C18 10.5 18 13.5 16.5 15M19 6.5C22 9.5 22 14.5 19 17.5" : "M4 9.5V14.5H8L13 19V5L8 9.5ZM17 9.5L22 14.5M22 9.5L17 14.5"} /></svg>
              </button>
            </header>
            {urgent && <button onClick={() => setReread(true)} className="mx-5 mt-3 rounded-2xl bg-alert-bg px-4 py-3.5 text-left font-bold text-alert-ink underline underline-offset-4">{t.urgentAgain}</button>}
            <main key={`${tab}${p.id}`} className="arrive flex flex-1 flex-col">
              {tab === "home" && <Home fresh={fresh} onStart={() => (setChecking(true), setFresh(false), voice.line("weight"), window.scrollTo(0, 0))} />}
              {tab === "progress" && <Progress />}
              {tab === "pip" && <PipChat />}
              {tab === "messages" && <Messages />}
              {tab === "plan" && <Plan />}
            </main>
            <nav aria-label="Homeward" className="sticky bottom-0 z-20 border-t border-line bg-white px-1.5">
              <ul className="grid grid-cols-5">
                {(["home", "progress", "pip", "messages", "plan"] as Tab[]).map((x) => (
                  <li key={x}>
                    <button aria-current={tab === x ? "page" : undefined} onClick={() => go(x)} className="relative flex h-[76px] w-full flex-col items-center justify-end gap-1 rounded-2xl pb-2.5 text-[15px] font-semibold text-dim aria-[current]:text-deep">
                      {x === "pip" ? <Pip move="idle" className="absolute -top-5 w-[62px]" /> : <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[x]} /></svg>}
                      {t.tabs[x]}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        )}
      </div>
    </MeProvider>
  );
}
