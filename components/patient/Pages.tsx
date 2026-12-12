"use client";
import { useEffect, useState } from "react";
import { Translated } from "@/components/Translated";
import { setStill, useStill } from "@/components/pip/Pip";
import { clock, DAY, midnight } from "@/lib/care";
import { LINES, type PatientLang } from "@/lib/pip/lines";
import { PLAN } from "@/lib/plan";
import { fixedTranslation } from "@/lib/seed";
import { speakLanguage, update, usePref, writeToNurse } from "@/lib/store";
import { weightSeries } from "@/lib/trend";
import { Big, Card, H1, LOCALE, useMe } from "./ui";

export const LANGS: Record<PatientLang, string> = { en: "English", es: "Español", tl: "Tagalog" };

/** A plant that grows with every check-in. It never shows a missed day. */
function Plant({ leaves }: { leaves: number }) {
  const n = Math.min(leaves, 14);
  const tall = 40 + n * 13;
  return (
    <svg viewBox={`0 ${150 - tall} 220 ${110 + tall}`} className="mx-auto w-[200px]" aria-hidden>
      <path d={`M110 216C${104 + (n % 3) * 4} ${216 - tall * 0.5} ${116 - (n % 3) * 4} ${216 - tall * 0.7} 110 ${216 - tall}`} fill="none" stroke="#4E9A6B" strokeWidth={6} strokeLinecap="round" />
      {Array.from({ length: n }, (_, i) => {
        const y = 216 - 30 - i * 13;
        const side = i % 2 ? 1 : -1;
        const k = 1 - i * 0.028;
        return <path key={i} transform={`translate(110 ${y}) scale(${side * k} ${k})`} d="M0 0C14 -26 44 -30 62 -22C54 -2 26 12 0 0Z" fill={i % 3 ? "#6DBB84" : "#8CCFC0"} />;
      })}
      <path d="M72 212H148L140 250C139 255 136 257 131 257H89C84 257 81 255 80 250Z" fill="#367F83" />
      <rect x="66" y="202" width="88" height="16" rx="8" fill="#5DB2AA" />
    </svg>
  );
}

export function Progress() {
  const { p, care, t, lang } = useMe();
  const items = care.items.filter((i) => i.checkIn.patientId === p.id);
  const done = new Set(items.filter((i) => i.via === "form" || i.via === "message").map((i) => i.checkIn.day)).size;
  const pts = weightSeries(p, items.map((i) => i.checkIn)).slice(-8);
  const kg = pts.map((x) => x.kg);
  const lo = Math.min(...kg) - 0.4, hi = Math.max(...kg) + 0.4;
  const W = 340, H = 170, d0 = pts[0].day, span = Math.max(1, pts.at(-1)!.day - d0);
  const x = (d: number) => 28 + ((d - d0) / span) * (W - 56), y = (v: number) => 34 + ((hi - v) / (hi - lo)) * (H - 74);
  const date = (day: number) => (day === 0 ? t.atDischarge : new Date(midnight(Date.parse(`${p.dischargeDate}T12:00`)) + day * DAY + DAY / 2).toLocaleDateString(LOCALE[lang], { day: "numeric", month: "short" }));
  return (
    <div className="px-5 pb-8 pt-5">
      <H1>{t.progressTitle}</H1>
      <Card className="mt-5 text-center">
        <Plant leaves={done} />
        <p className="mt-3 font-semibold">{t.progressLeaves(done)}</p>
      </Card>
      <Card className="mt-5">
        <h2 className="font-bold">{t.weightChart}</h2>
        {pts.length < 2 ? <p className="mt-2 text-dim">{t.weightEmpty}</p> : (
          <>
            <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 w-full" role="img" aria-label={pts.map((q) => `${date(q.day)}: ${q.kg.toFixed(1)} kg`).join(", ")}>
              <polyline points={pts.map((q) => `${x(q.day)},${y(q.kg)}`).join(" ")} fill="none" stroke="#367F83" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
              {pts.map((q, i) => {
                const end = i === 0 || i === pts.length - 1;
                return (
                  <g key={q.day} fill="#17384A" fontSize={end ? 17 : 14} textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"}>
                    <circle cx={x(q.day)} cy={y(q.kg)} r={end ? 7 : 5} fill="#367F83" stroke="#fff" strokeWidth={2.5} />
                    {end && <text x={x(q.day) + (i ? 10 : -10)} y={y(q.kg) - 14} fontWeight={800}>{q.kg.toFixed(1)} kg</text>}
                    {end && <text x={x(q.day) + (i ? 10 : -10)} y={H - 8} fontSize={15} fill="#4C6572">{date(q.day)}</text>}
                  </g>
                );
              })}
            </svg>
            <p className="mt-3 text-dim">{t.weightNote}</p>
          </>
        )}
      </Card>
    </div>
  );
}

export function Messages() {
  const { p, care, t, lang, voice } = useMe();
  const [text, setText] = useState("");
  const chat = care.chats[p.id] ?? [];
  const n = chat.length;
  useEffect(() => {
    update((c) => (c.seen[p.id] === n ? c : { ...c, seen: { ...c.seen, [p.id]: n } }));
    window.scrollTo(0, document.documentElement.scrollHeight);
  }, [n, p.id]);
  return (
    <div className="flex flex-1 flex-col px-5 pb-6 pt-5">
      <H1>{t.messagesTitle}</H1>
      <ol className="mt-5 grid flex-1 content-start gap-3.5">
        {n === 0 && <li className="text-dim">{t.messagesEmpty}</li>}
        {chat.map((m, i) => {
          // fixed texts follow the language the patient reads in now; what a nurse wrote keeps its words, with a translation under it
          const text = m.from === "patient" ? m.text : (fixedTranslation(m.text, lang) ?? m.text);
          return (
          <li key={i} className={`max-w-[90%] rounded-3xl px-5 py-3.5 leading-snug ${m.from === "patient" ? "justify-self-end rounded-br-lg bg-teal text-white" : m.from === "system" ? "bg-alert-bg ring-2 ring-alert-ink" : "rounded-bl-lg bg-white ring-1 ring-line"}`}>
            <p className={`text-[16px] ${m.from === "patient" ? "" : "text-dim"}`}>{t.from[m.from]}{m.at && `, ${new Date(m.at).toLocaleDateString(LOCALE[lang], { weekday: "short" })} ${clock(m.at)}`}</p>
            <p className="mt-0.5 whitespace-pre-line">{text}</p>
            {m.from !== "patient" && m.lang && m.lang !== lang && text === m.text && <Translated text={text} from={m.lang} to={lang} className="mt-2 border-t border-line pt-2" />}
            {m.from === "nurse" && voice.on && <button onClick={() => voice.say(text)} className="link mt-1.5 min-h-11 text-[17px]">{t.listen}</button>}
          </li>
          );
        })}
      </ol>
      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (!text.trim()) return;
          writeToNurse(p, text.trim());
          setText("");
        }}
      >
        <label htmlFor="to-nurse" className="font-bold">{t.write}</label>
        <textarea id="to-nurse" rows={3} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="not-urgent" className="mt-2 w-full rounded-3xl bg-white p-5 text-[19px] leading-snug ring-2 ring-line focus:outline-none focus:ring-teal" />
        <p id="not-urgent" className="mb-3 mt-1 text-[17px] text-dim">{t.notUrgent}</p>
        <Big disabled={!text.trim()}>{t.sendMessage}</Big>
      </form>
    </div>
  );
}

export function Plan() {
  const { p, care, now, t, lang, voice } = useMe();
  const [, setMe] = usePref("me", "maria");
  const still = useStill();
  const visit = care.tasks.filter((x) => x.patientId === p.id && x.kind === "visit" && x.due > now).sort((a, b) => a.due - b.due)[0];
  const choice = "min-h-12 flex-1 rounded-full px-3 font-bold text-deep ring-2 ring-inset ring-line hover:bg-soft aria-pressed:bg-teal aria-pressed:text-white aria-pressed:ring-0";
  return (
    <div className="px-5 pb-8 pt-5">
      <H1>{t.planTitle}</H1>
      <Card className="mt-5">
        <ol className="divide-y divide-line">
          {PLAN[lang].map(([title, text], i) => (
            <li key={title} className={i === PLAN[lang].length - 1 ? "-mx-2 mt-2 rounded-2xl !border-0 bg-alert-bg px-4 py-3.5" : "py-3.5 first:pt-0"}>
              <b className={i === PLAN[lang].length - 1 ? "text-alert-ink" : ""}>{title}</b>
              <p className={i === PLAN[lang].length - 1 ? "" : "text-dim"}>{text}</p>
            </li>
          ))}
        </ol>
      </Card>
      <Card className="mt-5">
        <h2 className="font-bold">{t.nextVisit}</h2>
        <p className="mt-1">{visit ? `${visit.title}, ${new Date(visit.due).toLocaleDateString(LOCALE[lang], { weekday: "long", day: "numeric", month: "long" })}, ${clock(visit.due)}` : t.noVisit}</p>
      </Card>
      {p.meds.length > 0 && (
        <Card className="mt-5">
          <h2 className="font-bold">{t.medicines}</h2>
          <ul className="mt-1 divide-y divide-line">{p.meds.map((m) => <li key={m.name} className="py-3"><b className="inline-block first-letter:uppercase">{t.medNames[m.name] ?? m.name}</b> {m.dose}<span className="block text-dim">{t.times[m.schedule] ?? m.schedule}</span></li>)}</ul>
        </Card>
      )}
      <Card className="mt-5 grid gap-5">
        <h2 className="font-bold">{t.settings}</h2>
        <Setting label={t.language}>{(Object.keys(LANGS) as PatientLang[]).map((l) => <button key={l} lang={l} aria-pressed={lang === l} onClick={() => speakLanguage(p.id, l)} className={choice}>{LANGS[l]}</button>)}</Setting>
        <Setting label={t.sound}>
          <button aria-pressed={voice.on} onClick={() => !voice.on && voice.toggle()} className={choice}>{t.on}</button>
          <button aria-pressed={!voice.on} onClick={() => voice.on && voice.toggle()} className={choice}>{t.off}</button>
        </Setting>
        <Setting label={t.motion}>
          <button aria-pressed={!still} onClick={() => setStill(false)} className={choice}>{t.on}</button>
          <button aria-pressed={still} onClick={() => setStill(true)} className={choice}>{t.off}</button>
        </Setting>
      </Card>
      <label lang="en" className="mt-6 block text-[17px] text-dim">
        Demo: play another made-up patient
        <select value={p.id} onChange={(e) => setMe(e.target.value)} className="mt-1.5 min-h-12 w-full rounded-2xl bg-white px-4 text-navy ring-1 ring-inset ring-[#A9BDC2]">
          {care.patients.map((x) => <option key={x.id} value={x.id}>{x.name}, {LANGS[(x.language in LINES ? x.language : "en") as PatientLang]}</option>)}
        </select>
      </label>
    </div>
  );
}

const Setting = ({ label, children }: { label: string; children: React.ReactNode }) => <div role="group" aria-label={label}><p className="mb-2 text-dim">{label}</p><div className="flex gap-2">{children}</div></div>;
