"use client";
import { useEffect, useRef, useState } from "react";
import { Pip } from "@/components/pip/Pip";
import { clock, firstName, midnight, openCall, sameDay } from "@/lib/care";
import { CHEERS } from "@/lib/pip/lines";
import type { Move } from "@/lib/pip/moves";
import { fixedTranslation } from "@/lib/seed";
import { usePref } from "@/lib/store";
import { Big, Bubble, Card, H1, LOCALE, RunIn, useMe } from "./ui";

export function Home({ fresh, onStart }: { fresh: boolean; onStart: () => void }) {
  const { p, care, now, t, lang, voice, go } = useMe();
  const [bubble, setBubble] = useState<string | null>(null);
  const [act, setAct] = useState<Move | null>(null);
  const next = useRef(0);
  const calm = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(calm.current), []);

  const mine = care.items.filter((i) => i.checkIn.patientId === p.id);
  const today = mine.filter((i) => sameDay(i.at, now) && (i.via === "form" || i.via === "message")).at(-1);
  const booked = openCall(care, p.id);
  const call = booked && booked.due > now - 3_600_000 ? booked : undefined;
  const green = today?.checkIn.risk.level === "green";
  const chat = care.chats[p.id] ?? [];
  const hello = today || call ? undefined : chat.findLast((m) => m.daily && m.at && sameDay(m.at, now));
  const helloText = hello ? (fixedTranslation(hello.text, lang) ?? hello.text) : "";
  const unread = chat.slice(care.seen[p.id] ?? 0).some((m) => m.from === "nurse" && m !== hello);
  const name = firstName(p);

  // Pip tells the patient about a call the moment the nurse books it
  const callId = call?.id;
  const known = useRef(callId);
  useEffect(() => {
    if (callId && callId !== known.current) voice.line("booked");
    known.current = callId;
  }, [callId, voice]);

  function cheer(key = CHEERS[next.current++ % CHEERS.length]) {
    setBubble(voice.words[key]);
    voice.line(key);
    setAct(next.current % 2 ? "celebrate" : "wave");
    clearTimeout(calm.current);
    calm.current = setTimeout(() => (setAct(null), setBubble(null)), 6000);
  }
  const resting: Move = call || (today && !green) ? "comfort" : "idle";
  const move: Move = voice.talking && act !== "celebrate" ? "talk" : (act ?? (today || call ? resting : "wave"));

  return (
    <div className="flex flex-col px-5 pb-8 pt-5">
      <H1>{call ? (sameDay(call.due, now) ? t.callTitle(clock(call.due)) : t.callTitleLater(new Date(call.due).toLocaleDateString(LOCALE[lang], { weekday: "long" }), clock(call.due))) : today ? t.doneTitle(name) : t.hello(new Date(now).getHours(), name)}</H1>
      {hello ? (
        <Card className="mt-3.5 py-4">
          <p className="text-[17px] text-dim">{t.from.nurse}, {clock(hello.at!)}</p>
          <p className="mt-0.5 whitespace-pre-line font-semibold">{helloText}</p>
          <div className="flex flex-wrap gap-x-6">
            <button onClick={() => go("messages")} className="link mt-1 min-h-11">{t.write}</button>
            {voice.on && <button onClick={() => voice.say(helloText)} className="link mt-1 min-h-11">{t.listen}</button>}
          </div>
        </Card>
      ) : (
        <p className="mt-2.5 text-pretty text-dim">{call ? t.callText : today ? (green ? t.doneText : t.doneReview) : t.readyText}</p>
      )}

      <div className="relative mx-auto mt-5 w-full max-w-[300px]">
        <div className={`mb-3 grid place-items-center text-center ${hello ? "" : "min-h-[64px]"}`}><Bubble>{bubble ?? t.sayHi}</Bubble></div>
        <button onClick={() => cheer()} aria-label={t.sayHi} className="mx-auto block w-[216px] rounded-[90px] active:scale-[0.98]">
          {fresh && !act ? <RunIn then={green ? "celebrate" : "comfort"} /> : <Pip move={move} />}
        </button>
      </div>

      <div className="mt-5 grid gap-3">
        {!today && <Big onClick={onStart}>{t.startCheckin}</Big>}
        <Big line={!today} onClick={() => go("pip")}>{t.chatWith}</Big>
      </div>

      {unread && (
        <Card className="mt-5 flex items-center justify-between gap-4">
          <b>{t.newMessage}</b>
          <button onClick={() => go("messages")} className="btn">{t.open}</button>
        </Card>
      )}
      {today && (
        <Card className="mt-5">
          <h2 className="font-bold">{t.sent}</h2>
          <ul className="mt-2 grid gap-1 text-dim">
            {today.checkIn.answers.weightKg !== null && <li>{today.checkIn.answers.weightKg.toFixed(1)} kg</li>}
            <li>
              {(["chestPain", "breathlessAtRest", "fainted", "breathlessLyingDown", "dizziness"] as const).filter((k) => today.checkIn.answers[k]).map((k) => t.signs[k]).concat(today.checkIn.answers.ankleSwelling === "worse" ? [t.signs.ankle] : []).join(", ") || t.noSymptoms}
            </li>
            <li>{today.checkIn.answers.missedMeds.length ? `${t.missedMeds}: ${today.checkIn.answers.missedMeds.map((m) => t.medNames[m] ?? m).join(", ")}` : t.allMeds}</li>
            {today.checkIn.patientText && <li>“{today.checkIn.patientText}”</li>}
          </ul>
          <button onClick={onStart} className="link mt-3 min-h-11">{t.fix}</button>
        </Card>
      )}
      <Medicines onAll={() => cheer("cheer2")} />
    </div>
  );
}

function Medicines({ onAll }: { onAll: () => void }) {
  const { p, now, t } = useMe();
  const [raw, setRaw] = usePref(`taken-${p.id}-${midnight(now)}`, "[]");
  const taken = JSON.parse(raw) as string[];
  if (p.meds.length === 0) return null;
  return (
    <Card className="mt-5">
      <h2 className="font-bold">{t.medsToday}</h2>
      <ul className="mt-1 divide-y divide-line">
        {p.meds.map((m) => {
          const on = taken.includes(m.name);
          return (
            <li key={m.name} className="flex items-center justify-between gap-3 py-3">
              <p className="leading-snug"><b className="first-letter:uppercase inline-block">{t.medNames[m.name] ?? m.name}</b><span className="block text-[17px] text-dim">{m.dose}, {t.times[m.schedule] ?? m.schedule}</span></p>
              <button
                aria-pressed={on}
                onClick={() => {
                  const out = on ? taken.filter((x) => x !== m.name) : [...taken, m.name];
                  setRaw(JSON.stringify(out));
                  if (!on && out.length === p.meds.length) onAll();
                }}
                className="min-h-12 shrink-0 rounded-full px-5 text-[17px] font-bold text-deep ring-2 ring-inset ring-teal hover:bg-soft aria-pressed:bg-soft aria-pressed:ring-0"
              >
                {on ? t.taken : t.take}<span className="sr-only">: {t.medNames[m.name] ?? m.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
