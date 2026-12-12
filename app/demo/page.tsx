"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { NurseQueue } from "@/components/NurseQueue";
import { StateMark } from "@/components/StateMark";
import { FallWatch, type Shown } from "@/components/FallWatch";
import { Patients } from "@/components/Patients";
import { PhonePanel } from "@/components/PhonePanel";
import { TelegramLink, type Tg } from "@/components/TelegramLink";
import { COMPANION_GREETING, dailyQuestion, EMPTY_ANSWERS, FALL_MESSAGE, RECEIVED, seedPatients, telegramWelcome, UNREADABLE } from "@/lib/seed";
import { groupQueue } from "@/lib/queue";
import { isLang, LANGS, type Lang } from "@/lib/translate";
import { missedCheckIn } from "@/lib/trend";
import { companionAlert } from "@/lib/companion";
import type { CompanionResult } from "@/lib/companion-agent";
import type { ChatMsg, CheckIn, Patient } from "@/lib/types";

type Item = { key: string; checkIn: CheckIn };
type State = {
  day: number;
  patients: Patient[];
  chats: Record<string, ChatMsg[]>;
  companion: Record<string, ChatMsg[]>;
  items: Item[];
  lastWeight: Record<string, number | null>;
  selected: string;
};

const STORAGE_KEY = "followup-demo-v2";
const READ_KEY = "homeward-translate-to";
const TG_KEY = "homeward-telegram";
const TONE = { red: "text-mred", amber: "text-mamber", green: "text-mgreen" } as const;
const TALLY = { red: "call today", amber: "to watch", green: "on track" } as const;
const fresh = (): State => ({
  day: 0,
  patients: seedPatients,
  chats: Object.fromEntries(seedPatients.map((p) => [p.id, []])),
  companion: Object.fromEntries(seedPatients.map((p) => [p.id, []])),
  items: [],
  lastWeight: Object.fromEntries(seedPatients.map((p) => [p.id, p.baselineWeightKg])),
  selected: seedPatients[0].id,
});

export default function Home() {
  const [s, setS] = useState<State>(fresh);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<{ text: string; retry: () => void }[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [mode, setMode] = useState<"care" | "companion">("care");
  const [companionBusy, setCompanionBusy] = useState(false);
  const [importing, setImporting] = useState(false);
  const [view, setView] = useState<"queue" | "patients" | "monitor">("queue");
  const [readIn, setReadIn] = useState<Lang>("en");
  const [watchedId, setWatchedId] = useState(seedPatients[0].id);
  const [watchState, setWatchState] = useState<Shown>("off");
  const [recordId, setRecordId] = useState(seedPatients[0].id);
  const [playing, setPlaying] = useState(false);
  const [tg, setTg] = useState<Tg | null>(null);
  const [tgDown, setTgDown] = useState(false);
  const [hearing, setHearing] = useState(0);

  async function importFhir() {
    setImporting(true);
    try {
      const res = await fetch("/api/fhir");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      const incoming = (data.patients as Patient[]).filter((p) => !s.patients.some((x) => x.id === p.id));
      setS((st) => ({
        ...st,
        patients: [...st.patients, ...incoming],
        chats: { ...st.chats, ...Object.fromEntries(incoming.map((p) => [p.id, []])) },
        companion: { ...st.companion, ...Object.fromEntries(incoming.map((p) => [p.id, []])) },
      }));
    } catch (e) {
      setErrors((er) => [...er, { text: `Hospital records import: ${e instanceof Error ? e.message : "failed"}`, retry: importFhir }]);
    } finally {
      setImporting(false);
    }
  }

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setS(JSON.parse(saved));
      const lang = localStorage.getItem(READ_KEY);
      if (isLang(lang)) setReadIn(lang);
      const linked = localStorage.getItem(TG_KEY);
      if (linked) setTg(JSON.parse(linked));
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }, [s, loaded]);
  useEffect(() => {
    if (loaded) localStorage.setItem(READ_KEY, readIn);
  }, [readIn, loaded]);
  useEffect(() => {
    if (!loaded) return;
    if (tg) localStorage.setItem(TG_KEY, JSON.stringify(tg));
    else localStorage.removeItem(TG_KEY);
  }, [tg, loaded]);

  /** Also sends a message to the patient's real phone, when one is linked. */
  async function deliver(id: string, text: string, to = tg) {
    if (!to || to.patientId !== id) return;
    try {
      const res = await fetch("/api/telegram/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link: to.link, text }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? `HTTP ${res.status}`);
    } catch (e) {
      const msg = `Not delivered on Telegram: "${text.slice(0, 60)}…" (${e instanceof Error ? e.message : "failed"})`;
      const retry = () => {
        setErrors((er) => er.filter((x) => x.text !== msg));
        deliver(id, text, to);
      };
      setErrors((er) => [...er, { text: msg, retry }]);
    }
  }

  // shortcut: reloading the page while a voice message is being read loses it; a server-side store would keep it
  async function hear(to: Tg, id: number) {
    const p = s.patients.find((x) => x.id === to.patientId);
    if (!p) return;
    setHearing((n) => n + 1);
    let text = "";
    try {
      const res = await fetch("/api/telegram/voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link: to.link, id, language: p.language }),
      });
      if (res.ok) text = (await res.json()).text;
    } catch {}
    setHearing((n) => n - 1);
    if (text) now.current.receive(p, text, true);
    else deliver(p.id, UNREADABLE[p.language] ?? UNREADABLE.en, to);
  }

  function fromTelegram(to: Tg, messages: { text: string; voiceId?: number }[]) {
    const p = s.patients.find((x) => x.id === to.patientId);
    if (!p) return;
    for (const m of messages) if (m.voiceId) hear(to, m.voiceId);
    if (messages.some((m) => !m.text && !m.voiceId)) deliver(p.id, UNREADABLE[p.language] ?? UNREADABLE.en, to);
    // people split one answer over several messages; read what arrived together as one reply
    const said = messages.filter((m) => m.text);
    if (said.length > 0) receive(p, said.map((m) => m.text).join("\n"));
  }

  // the poll loop outlives many renders, so it reads the current ones from here
  const now = useRef({ tg, fromTelegram, receive });
  useEffect(() => {
    now.current = { tg, fromTelegram, receive };
  });
  const link = tg?.link;
  useEffect(() => {
    if (!link) return;
    let live = true;
    let fails = 0;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      const to = now.current.tg;
      if (to) {
        try {
          const res = await fetch("/api/telegram/poll", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ link, after: to.after }),
          });
          const data = await res.json();
          if (!live) return;
          if (res.status === 403) {
            setTg(null);
            return setErrors((er) => [...er, { text: "The Telegram link has expired. Connect again to keep using it.", retry: () => setErrors([]) }]);
          }
          if (!res.ok) throw new Error();
          fails = 0;
          setTgDown(false);
          if (data.messages.length > 0) {
            setTg((t) => t && { ...t, after: data.after });
            now.current.fromTelegram(to, data.messages);
          }
        } catch {
          if (!live) return;
          if (++fails >= 3) setTgDown(true);
        }
      }
      timer = setTimeout(poll, 2500);
    };
    poll();
    return () => {
      live = false;
      clearTimeout(timer);
      setTgDown(false);
    };
  }, [link]);

  const push = (id: string, ...msgs: ChatMsg[]) =>
    setS((st) => ({ ...st, chats: { ...st.chats, [id]: [...st.chats[id], ...msgs] } }));

  async function checkIn(p: Patient, day: number, patientText: string, history: ChatMsg[], prevWeightKg: number | null) {
    setBusy((b) => ({ ...b, [p.id]: true }));
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient: p, day, patientText, history, prevWeightKg }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      const c: CheckIn = { ...(data as CheckIn), patientText };
      setS((st) => ({
        ...st,
        items: [...st.items, { key: `${p.id}-${day}-${Date.now()}`, checkIn: c }],
        lastWeight: c.answers.weightKg !== null ? { ...st.lastWeight, [p.id]: c.answers.weightKg } : st.lastWeight,
        chats: c.risk.emergency
          ? { ...st.chats, [p.id]: [...st.chats[p.id], { from: "system", text: c.draftReply, day }] }
          : st.chats,
      }));
      if (c.risk.emergency) deliver(p.id, c.draftReply);
    } catch (e) {
      const text = `${p.name}, day ${day}: ${e instanceof Error ? e.message : "check-in failed"}`;
      const retry = () => {
        setErrors((er) => er.filter((x) => x.text !== text));
        checkIn(p, day, patientText, history, prevWeightKg);
      };
      setErrors((er) => [...er, { text, retry }]);
    } finally {
      setBusy((b) => ({ ...b, [p.id]: false }));
    }
  }

  function advance() {
    const day = s.day + 1;
    setS((st) => ({ ...st, day }));
    for (const p of s.patients) {
      const q: ChatMsg = { from: "agent", text: dailyQuestion(p), day };
      if (tg?.patientId === p.id) {
        // a real person is answering: no script, and a day that ends without a word from them was missed
        const silent = s.day > 0 && !s.chats[p.id].some((m) => m.from === "patient" && m.day === s.day);
        push(p.id, q);
        deliver(p.id, q.text);
        if (silent) {
          setS((st) => ({
            ...st,
            items: [...st.items, { key: `${p.id}-${s.day}-missed`, checkIn: missedCheckIn(p, s.day, st.items.map((i) => i.checkIn)) }],
          }));
        }
        continue;
      }
      const answer = p.script[day];
      if (!answer) {
        // shortcut: in the demo "no scripted reply" stands for "no reply by noon"
        push(p.id, q);
        setS((st) => ({
          ...st,
          items: [...st.items, { key: `${p.id}-${day}-missed`, checkIn: missedCheckIn(p, day, st.items.map((i) => i.checkIn)) }],
        }));
        continue;
      }
      const a: ChatMsg = { from: "patient", text: answer, day };
      push(p.id, q, a);
      checkIn(p, day, answer, [...s.chats[p.id], q], s.lastWeight[p.id]);
    }
  }

  function receive(p: Patient, text: string, voice?: boolean) {
    const day = Math.max(s.day, 1);
    const msg: ChatMsg = { from: "patient", text, day, ...(voice && { voice }) };
    const receipt = RECEIVED[p.language] ?? RECEIVED.en;
    push(p.id, msg, { from: "agent", text: receipt, day });
    deliver(p.id, receipt);
    checkIn(p, day, text, s.chats[p.id], s.lastWeight[p.id]);
  }
  const send = (text: string, voice?: boolean) => receive(s.patients.find((x) => x.id === s.selected)!, text, voice);

  async function talk(text: string, voice?: boolean) {
    const p = s.patients.find((x) => x.id === s.selected)!;
    const day = Math.max(s.day, 1);
    const history = s.companion[p.id];
    const msg: ChatMsg = { from: "patient", text, day, ...(voice && { voice }) };
    const addTo = (id: string, m: ChatMsg) => setS((st) => ({ ...st, companion: { ...st.companion, [id]: [...st.companion[id], m] } }));
    addTo(p.id, msg);
    setCompanionBusy(true);
    try {
      const res = await fetch("/api/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient: p, history, text }),
      });
      const r = await res.json();
      if (!res.ok) throw new Error(r.error ?? `HTTP ${res.status}`);
      const out = r as CompanionResult;
      addTo(p.id, { from: out.flag === "crisis" ? "system" : "agent", text: out.reply, day });
      if (out.flag === "crisis" || out.flag === "distress") {
        const c = { ...companionAlert(p, day, out.flag, out.noteForNurse ?? "Raised from companion chat.", out.nurseMessage ?? ""), patientText: text };
        setS((st) => ({ ...st, items: [...st.items, { key: `${p.id}-companion-${Date.now()}`, checkIn: c }] }));
      }
      // medical questions are never answered by the companion: they go through the check-in agent to the nurse
      if (out.flag === "clinical") checkIn(p, day, text, s.chats[p.id], s.lastWeight[p.id]);
    } catch (e) {
      setErrors((er) => [...er, { text: `Companion, ${p.name}: ${e instanceof Error ? e.message : "failed"}`, retry: () => talk(text, voice) }]);
    } finally {
      setCompanionBusy(false);
    }
  }

  function update(key: string, patch: Partial<CheckIn>, reply?: string) {
    if (reply) deliver(s.items.find((i) => i.key === key)!.checkIn.patientId, reply);
    setS((st) => {
      const item = st.items.find((i) => i.key === key)!;
      const id = item.checkIn.patientId;
      return {
        ...st,
        items: st.items.map((i) => (i.key === key ? { ...i, checkIn: { ...i.checkIn, ...patch } } : i)),
        chats: reply ? { ...st.chats, [id]: [...st.chats[id], { from: "nurse", text: reply, day: item.checkIn.day }] } : st.chats,
      };
    });
  }

  const selected = s.patients.find((p) => p.id === s.selected) ?? s.patients[0];
  const record = s.patients.find((p) => p.id === recordId) ?? s.patients[0];
  const watched = s.patients.find((p) => p.id === watchedId) ?? s.patients[0];
  const latest = (id: string) => s.items.filter((i) => i.checkIn.patientId === id).at(-1)?.checkIn.risk.level;
  // one count per patient, by their latest check-in
  const tally = (["red", "amber", "green"] as const).map((l) => [l, s.patients.filter((p) => latest(p.id) === l).length] as const);
  const reading = s.patients.filter((p) => busy[p.id]);
  const anyBusy = Object.values(busy).some(Boolean);

  function fall() {
    const day = Math.max(s.day, 1);
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const text = FALL_MESSAGE[watched.language] ?? FALL_MESSAGE.en;
    const c: CheckIn = {
      patientId: watched.id,
      day,
      answers: EMPTY_ANSWERS,
      risk: { level: "red", emergency: true, reasons: ["Possible fall detected by home camera"] },
      draftReply: text,
      nurseSummary: `Home camera detected a possible fall at ${time}: fast drop, then lying on the floor for 3+ seconds. Call the patient now.`,
      labelSources: [],
      status: "escalated",
    };
    setS((st) => ({
      ...st,
      items: [...st.items, { key: `${watched.id}-fall-${Date.now()}`, checkIn: c }],
      chats: { ...st.chats, [watched.id]: [...st.chats[watched.id], { from: "system", text, day }] },
    }));
    deliver(watched.id, text);
  }

  const needs = groupQueue(s.items, (i) => i.checkIn).needs.length;
  const watching = watchState !== "off" && watchState !== "lost";
  const imported = s.patients.filter((p) => p.id.startsWith("fhir-")).length;

  const patientTabs = (current: string, pick: (id: string) => void, label: string) => (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {s.patients.map((p) => (
        <button
          key={p.id}
          aria-pressed={p.id === current}
          onClick={() => pick(p.id)}
          className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold transition-colors duration-150 ${p.id === current ? "border-chalk bg-chalk text-glass" : "border-tape hover:bg-panel-2"}`}
        >
          {latest(p.id) && (
            <span role="img" className={p.id === current ? "" : TONE[latest(p.id)!]} aria-label={`latest: ${latest(p.id)}`}>
              <StateMark state={latest(p.id)!} className="size-3.5" />
            </span>
          )}
          {p.name.split(" ")[0]}
        </button>
      ))}
    </div>
  );

  const importButton = (
    <button
      onClick={importFhir}
      disabled={importing || imported > 0}
      className="rounded-md border border-tape px-4 py-2 font-bold hover:bg-panel-2 disabled:text-chalk-dim disabled:hover:bg-transparent"
    >
      {importing ? "Reading hospital records…" : imported ? `${imported} patients imported (FHIR)` : "Import patients (FHIR)"}
    </button>
  );

  return (
    <div className={playing ? "xl:pr-[420px]" : ""}>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-30 focus:rounded focus:bg-chalk focus:px-4 focus:py-2 focus:text-glass">
        Skip to content
      </a>
      <header className="sticky top-0 z-20 border-b border-tape bg-glass">
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center gap-x-3 gap-y-1 px-5 pt-2 sm:gap-x-8 md:px-8">
          <Link href="/" className="group -m-2 flex items-center gap-2.5 p-2 text-lg font-bold">
            <svg viewBox="0 0 24 24" className="size-6 origin-left text-mred transition-transform duration-150 group-hover:scale-x-125" aria-hidden>
              <path d="M3 12 H8 L10 7 L13 17 L15 12 H21" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Homeward <span className="font-normal text-chalk-dim max-sm:hidden">for nurses</span>
          </Link>
          <nav aria-label="Views" className="flex gap-6 max-sm:gap-4 max-sm:order-3 max-sm:w-full">
            {(["queue", "patients", "monitor"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                aria-current={view === v ? "page" : undefined}
                className={`-mb-px flex items-center gap-2 whitespace-nowrap border-b-2 py-3 font-bold transition-colors duration-150 ${view === v ? "border-chalk" : "border-transparent text-chalk-dim hover:text-chalk"}`}
              >
                {v === "queue" ? "Nurse queue" : v === "patients" ? "Patients" : "Monitoring"}
                {v === "queue" && needs > 0 && <span className="rounded-full bg-panel-2 px-2 text-sm tabular-nums text-chalk">{needs}</span>}
                {v === "monitor" && watchState !== "off" && (
                  <span className={`text-sm ${watchState === "fall" ? "text-mred" : watchState === "down" || watchState === "lost" ? "text-mamber" : "text-chalk-dim"}`}>
                    {watchState === "fall" ? "Fall" : watchState === "down" ? "On floor" : watchState === "lost" ? "Camera lost" : watchState === "loading" ? "Starting" : "On"}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <label className="ml-auto flex items-center gap-2 py-1.5 text-[15px]">
            <span className="whitespace-nowrap text-chalk-dim">Translate to</span>
            <select
              value={readIn}
              onChange={(e) => setReadIn(e.target.value as Lang)}
              className="rounded-md border border-tape bg-panel px-2.5 py-2 font-bold text-chalk hover:bg-panel-2 max-sm:w-28"
            >
              {Object.entries(LANGS).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-[1800px] px-5 pb-40 pt-5 md:px-8">
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
          <h1 className="text-3xl font-bold tracking-tight">{s.day === 0 ? "Discharged today" : `Day ${s.day} after discharge`}</h1>
          {s.items.length > 0 && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 tabular-nums" aria-label="Patients by latest risk">
              {tally.map(([l, n]) => (
                <li key={l} className="flex items-center gap-1.5">
                  <StateMark state={l} className={`size-4 ${TONE[l]}`} />
                  <b>{n}</b> <span className="text-chalk-dim">{TALLY[l]}</span>
                </li>
              ))}
            </ul>
          )}
          {view === "patients" && <div className="ml-auto max-md:ml-0">{importButton}</div>}
        </div>

        {errors.length > 0 && (
          <div role="alert" className="mt-4 rounded-md border border-mred/60 bg-mred/10 p-3 text-chalk">
            {errors.map((e, i) => (
              <p key={i}>
                {e.text}{" "}
                <button onClick={e.retry} className="font-bold underline">
                  Retry
                </button>
              </p>
            ))}
            <button onClick={() => setErrors([])} className="mt-1 text-sm underline">
              Dismiss
            </button>
          </div>
        )}

        {/* the views stay mounted, so drafts are kept and the camera keeps watching while the nurse works elsewhere */}
        <section aria-labelledby="queue-h" className={`mt-5 ${view === "queue" ? "" : "hidden"}`}>
          <h2 id="queue-h" className="sr-only">
            Nurse queue
          </h2>
          <NurseQueue
            items={s.items}
            patients={s.patients}
            reading={reading}
            readIn={readIn}
            onStart={advance}
            onApprove={(key, reply) => update(key, reply ? { status: "approved", draftReply: reply } : { status: "approved" }, reply)}
            onEscalate={(key) => update(key, { status: "escalated" })}
            onOpenPatient={(id) => {
              setRecordId(id);
              setView("patients");
              window.scrollTo(0, 0);
            }}
          />
        </section>

        {view === "patients" && (
          <section aria-labelledby="patients-h" className="mt-5">
            <h2 id="patients-h" className="sr-only">
              Patients
            </h2>
            <Patients
              patients={s.patients}
              checkIns={s.items.map((i) => i.checkIn)}
              chats={s.chats}
              selected={record}
              readIn={readIn}
              onSelect={setRecordId}
              onOpenQueue={() => setView("queue")}
            />
          </section>
        )}

        <section aria-labelledby="monitor-h" className={`mt-5 ${view === "monitor" ? "" : "hidden"}`}>
          <h2 id="monitor-h" className="sr-only">
            Home monitoring
          </h2>
          <FallWatch key={watched.id} patientName={watched.name} onFall={fall} onState={setWatchState} onOpenQueue={() => setView("queue")}>
            <div>
              <h3 className="mb-2 font-bold">Watching</h3>
              {patientTabs(watched.id, setWatchedId, "Choose who to watch")}
              {watching && <p className="mt-2 text-sm text-chalk-dim">Switching patient stops this camera.</p>}
            </div>
          </FallWatch>
        </section>
      </main>

      {playing && (
        <aside
          aria-labelledby="play-h"
          onKeyDown={(e) => e.key === "Escape" && setPlaying(false)}
          className="fixed bottom-0 right-0 top-0 z-30 flex w-full flex-col overflow-y-auto border-l-2 border-dashed border-ghost bg-panel p-4 sm:w-[420px]"
        >
          <div className="mb-3 flex items-start justify-between gap-4">
            <div>
              <h2 id="play-h" className="text-lg font-bold">
                Patient&apos;s phone (demo)
              </h2>
              <p className="text-sm text-chalk-dim">In real use this is on the patient&apos;s own phone. Nurses do not see it.</p>
            </div>
            <button autoFocus onClick={() => setPlaying(false)} className="rounded-md border border-tape px-3 py-1.5 font-bold hover:bg-panel-2">
              Close
            </button>
          </div>
          <div className="mb-3">{patientTabs(selected.id, (id) => setS((st) => ({ ...st, selected: id })), "Choose which patient to play")}</div>
          <TelegramLink
            key={selected.id}
            patient={selected}
            tg={tg}
            tgName={s.patients.find((p) => p.id === tg?.patientId)?.name ?? "a patient"}
            down={tgDown}
            hearing={hearing > 0}
            onLinked={(t) => {
              setTg(t);
              deliver(selected.id, telegramWelcome(selected) + (s.day > 0 ? `\n\n${dailyQuestion(selected)}` : ""), t);
            }}
            onDisconnect={() => setTg(null)}
          />
          <PhonePanel
            patient={selected}
            mode={mode}
            onMode={setMode}
            messages={(mode === "care" ? s.chats : s.companion)[selected.id] ?? []}
            intro={mode === "companion" ? (COMPANION_GREETING[selected.language] ?? COMPANION_GREETING.en)(selected.name.split(" ")[0]) : undefined}
            busy={mode === "care" ? !!busy[selected.id] : companionBusy}
            readIn={readIn}
            onSend={mode === "care" ? send : talk}
          />
        </aside>
      )}

      <section aria-label="Demo tools" className={`fixed inset-x-0 bottom-0 z-20 border-t-2 border-dashed border-ghost bg-panel ${playing ? "xl:right-[420px]" : ""}`}>
        <div className="mx-auto flex max-w-[1800px] flex-wrap items-center gap-x-4 gap-y-2 px-5 py-2.5 md:px-8">
          <p className="text-[15px] max-sm:w-full">
            <b>Demo tools</b> <span className="text-chalk-dim sm:max-lg:hidden">Made-up patients. Not part of the hospital app.</span>
            {tg && !playing && <span className="text-chalk-dim"> {tg.name} is playing {s.patients.find((p) => p.id === tg.patientId)?.name} on Telegram.</span>}
          </p>
          <div className="ml-auto flex gap-2 max-sm:ml-0 max-sm:w-full max-sm:justify-between">
            <button
              onClick={() => {
                setS(fresh());
                setErrors([]);
                setTg((t) => (t && seedPatients.some((p) => p.id === t.patientId) ? t : null));
              }}
              className="rounded-md px-3 py-2 font-bold underline decoration-tape underline-offset-4 hover:decoration-chalk"
            >
              Reset<span className="max-sm:sr-only"> demo</span>
            </button>
            <button onClick={() => setPlaying((v) => !v)} aria-expanded={playing} className="rounded-md border border-tape whitespace-nowrap px-4 py-2 font-bold max-sm:px-3 hover:bg-panel-2">
              Play a patient
            </button>
            {s.day > 0 && (
              <button
                onClick={advance}
                disabled={anyBusy}
                className="rounded-md border border-chalk whitespace-nowrap px-4 py-2 font-bold max-sm:px-3 transition-[transform,opacity,background-color] duration-100 hover:bg-panel-2 active:scale-[0.97] disabled:opacity-40"
              >
                Skip to day {s.day + 1}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
