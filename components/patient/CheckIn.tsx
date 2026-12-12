"use client";
import { useState } from "react";
import { Pip } from "@/components/pip/Pip";
import { weightBefore } from "@/lib/care";
import type { Line } from "@/lib/pip/lines";
import { EMPTY_ANSWERS } from "@/lib/seed";
import { submitCheckIn } from "@/lib/store";
import type { Answers } from "@/lib/types";
import { Big, H1, MicIcon, useMe, useMic } from "./ui";

const SIGNS = ["chestPain", "breathlessAtRest", "fainted", "breathlessLyingDown", "ankle", "dizziness", "none"] as const;
type Sign = (typeof SIGNS)[number];
const NOW: Sign[] = ["chestPain", "breathlessAtRest", "fainted"]; // these do not wait for the last step
const STEPS: Line[] = ["weight", "feel", "meds", "words"];

export function CheckIn({ onClose, onSent }: { onClose: () => void; onSent: () => void }) {
  const { p, care, now, t, voice } = useMe();
  const last = weightBefore(care, p, now);
  const [step, setStep] = useState(0);
  const [kg, setKg] = useState("");
  const [sure, setSure] = useState(false);
  const [bad, setBad] = useState(false);
  const [signs, setSigns] = useState<Sign[]>([]);
  const [meds, setMeds] = useState<"all" | "some" | null>(null);
  const [missed, setMissed] = useState<string[]>([]);
  const [words, setWords] = useState("");
  const mic = useMic(p.language, (heard) => setWords((w) => (w ? `${w} ${heard}` : heard)));

  const value = Number(kg.replace(",", "."));
  const diff = Math.round(Math.abs(value - last) * 10) / 10;
  const to = (n: number) => {
    setStep(n);
    window.scrollTo(0, 0);
    voice.line(STEPS[n]);
  };
  const nudge = (d: number) => {
    setSure(false);
    setBad(false);
    setKg((Math.round(((Number.isFinite(value) && kg ? value : last) + d) * 10) / 10).toFixed(1));
  };
  function fromWeight(skip: boolean) {
    if (skip) {
      setKg("");
      return to(1);
    }
    if (!(value >= 30 && value <= 300)) return setBad(true);
    if (diff >= 5 && !sure) return setSure(true); // asks once; the number is kept as typed
    to(1);
  }
  function submit() {
    const has = (s: Sign) => signs.includes(s);
    const answers: Answers = {
      ...EMPTY_ANSWERS,
      weightKg: kg ? Math.round(value * 10) / 10 : null,
      chestPain: has("chestPain"), breathlessAtRest: has("breathlessAtRest"), fainted: has("fainted"),
      breathlessLyingDown: has("breathlessLyingDown"), ankleSwelling: has("ankle") ? "worse" : "same", dizziness: has("dizziness"),
      missedMeds: meds === "some" ? missed : [],
    };
    const item = submitCheckIn(p, answers, words.trim());
    if (item.checkIn.risk.emergency) voice.hush();
    else voice.line("thanks");
    onSent();
  }
  const pick = (s: Sign) => setSigns((x) => (s === "none" ? (x.includes("none") ? [] : ["none"]) : x.includes(s) ? x.filter((y) => y !== s) : [...x.filter((y) => y !== "none"), s]));

  return (
    <div className="flex min-h-dvh flex-col px-5 pb-6 pt-4">
      <div className="flex items-center gap-4">
        <button onClick={() => (step ? to(step - 1) : (voice.hush(), onClose()))} className="-ml-2 min-h-12 rounded-full px-3 text-[19px] font-bold text-deep hover:bg-white">{t.back}</button>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#D3E6E2]" role="progressbar" aria-label={t.step(step + 1, 4)} aria-valuemin={1} aria-valuemax={4} aria-valuenow={step + 1}>
          <div className="h-full origin-left rounded-full bg-teal transition-transform duration-300" style={{ transform: `scaleX(${(step + 1) / 4})` }} />
        </div>
        <Pip move={mic.state === "on" ? "listen" : mic.state === "busy" ? "think" : voice.talking ? "talk" : "idle"} className="w-[76px] shrink-0" />
      </div>

      <div key={step} className="arrive flex flex-1 flex-col pt-3">
        {step === 0 && (
          <form className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); fromWeight(false); }}>
            <H1>{t.weightTitle}</H1>
            <p className="mt-2 text-dim" id="last">{t.lastTime(last.toFixed(1))}</p>
            <div className="mt-6 grid grid-cols-[68px_minmax(0,1fr)_68px] items-center gap-3">
              <Nudge label={t.less} onClick={() => nudge(-0.1)}>−</Nudge>
              <div className="rounded-3xl bg-white px-2 py-4 text-center ring-2 ring-line focus-within:ring-teal">
                <input
                  aria-label={`${t.weightTitle} (${t.kg})`}
                  aria-describedby="last"
                  aria-invalid={bad}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="00.0"
                  value={kg}
                  onChange={(e) => (setKg(e.target.value.replace(/[^\d.,]/g, "").slice(0, 5)), setSure(false), setBad(false))}
                  className="w-full bg-transparent text-center text-[52px] font-extrabold leading-none tabular-nums outline-none focus-visible:outline-none placeholder:text-[#B9CBCF]"
                />
                <p className="mt-1 text-dim">{t.kg}</p>
              </div>
              <Nudge label={t.more} onClick={() => nudge(0.1)}>+</Nudge>
            </div>
            <p role="alert" className="mt-4 font-semibold text-amber-ink">{bad ? t.weightBad : sure ? t.weightAsk(diff.toFixed(1)) : ""}</p>
            <div className="mt-auto grid gap-3 pt-8">
              <Big type="submit" disabled={!kg}>{sure ? t.weightYes : t.continue}</Big>
              <Big type="button" line onClick={() => fromWeight(true)}>{t.noWeight}</Big>
            </div>
          </form>
        )}

        {step === 1 && (
          <>
            <H1>{t.feelTitle}</H1>
            <p className="mb-4 mt-2 text-dim">{t.feelHint}</p>
            <div className="grid gap-2.5">{SIGNS.map((s) => <Tick key={s} on={signs.includes(s)} onClick={() => pick(s)}>{t.signs[s]}</Tick>)}</div>
            <div className="mt-auto pt-7">
              <Big disabled={!signs.length} onClick={() => (NOW.some((s) => signs.includes(s)) ? submit() : to(2))}>{t.continue}</Big>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <H1>{t.medsTitle}</H1>
            <ul className="mt-3 text-dim">{p.meds.map((m) => <li key={m.name}>{t.medNames[m.name] ?? m.name}, {t.times[m.schedule] ?? m.schedule}</li>)}</ul>
            <div className="mt-6 grid gap-2.5">
              <Tick on={meds === "all"} round onClick={() => setMeds("all")}>{t.medsAll}</Tick>
              <Tick on={meds === "some"} round onClick={() => setMeds("some")}>{t.medsSome}</Tick>
            </div>
            {meds === "some" && (
              <fieldset className="arrive mt-6 grid gap-2.5">
                <legend className="mb-2.5 font-bold">{t.medsWhich}</legend>
                {p.meds.map((m) => <Tick key={m.name} on={missed.includes(m.name)} onClick={() => setMissed((x) => (x.includes(m.name) ? x.filter((y) => y !== m.name) : [...x, m.name]))}>{t.medNames[m.name] ?? m.name}</Tick>)}
                <p className="mt-1 text-dim">{t.medsThanks}</p>
              </fieldset>
            )}
            <div className="mt-auto pt-7"><Big disabled={!meds || (meds === "some" && !missed.length)} onClick={() => to(3)}>{t.continue}</Big></div>
          </>
        )}

        {step === 3 && (
          <>
            <H1>{t.wordsTitle}</H1>
            <p className="mb-5 mt-2 text-dim" id="words-hint">{t.wordsHint}</p>
            <textarea aria-label={t.wordsTitle} aria-describedby="words-hint" value={words} onChange={(e) => setWords(e.target.value)} rows={5} maxLength={1500} className="w-full rounded-3xl bg-white p-5 text-[20px] leading-snug ring-2 ring-line focus:outline-none focus:ring-teal" />
            <button onClick={() => (voice.hush(), mic.state === "on" ? mic.stop() : mic.start())} disabled={mic.state === "busy"} className={`btn mt-3 min-h-[60px] rounded-[30px] text-[20px] ${mic.state === "on" ? "bg-navy" : "btn-line"}`}>
              <MicIcon stop={mic.state === "on"} />
              {mic.state === "on" ? `${t.stop} (${mic.secs})` : mic.state === "busy" ? t.hearing : t.speak}
            </button>
            <p role="status" className="mt-3 text-dim">{mic.error === "blocked" ? t.micBlocked : mic.error === "empty" ? t.micEmpty : ""}</p>
            <div className="mt-auto pt-7"><Big disabled={mic.state !== "idle"} onClick={submit}>{t.send}</Big></div>
          </>
        )}
      </div>
    </div>
  );
}

const Nudge = ({ label, ...p }: React.ComponentProps<"button"> & { label: string }) => <button type="button" {...p} aria-label={label} className="h-[68px] rounded-3xl bg-white text-[34px] font-bold leading-none text-deep ring-2 ring-line hover:bg-soft active:scale-[0.96]" />;

function Tick({ on, round = false, children, onClick }: { on: boolean; round?: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button role={round ? "radio" : "checkbox"} aria-checked={on} onClick={onClick} className="group flex min-h-[64px] w-full items-center gap-4 rounded-3xl bg-white px-5 py-3 text-left text-[20px] font-semibold leading-snug ring-2 ring-line hover:ring-[#A9C9C6] aria-checked:bg-soft aria-checked:ring-teal">
      <span className={`grid size-8 shrink-0 place-items-center ring-2 ring-inset ring-[#7E9AA5] group-aria-checked:bg-teal group-aria-checked:ring-0 ${round ? "rounded-full" : "rounded-[10px]"}`}>
        <svg viewBox="0 0 20 20" className="size-5 text-white opacity-0 group-aria-checked:opacity-100" aria-hidden><path d="M4 10.5L8.5 15L16 6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </span>
      {children}
    </button>
  );
}
