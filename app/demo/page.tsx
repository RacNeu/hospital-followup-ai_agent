"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { NurseQueue } from "@/components/NurseQueue";
import { StateMark } from "@/components/StateMark";
import { FallWatch } from "@/components/FallWatch";
import { PhonePanel } from "@/components/PhonePanel";
import { COMPANION_GREETING, dailyQuestion, EMPTY_ANSWERS, FALL_MESSAGE, seedPatients } from "@/lib/seed";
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
    } catch {}
    setLoaded(true);
  }, []);
  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  }, [s, loaded]);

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
      const c = data as CheckIn;
      setS((st) => ({
        ...st,
        items: [...st.items, { key: `${p.id}-${day}-${Date.now()}`, checkIn: c }],
        lastWeight: c.answers.weightKg !== null ? { ...st.lastWeight, [p.id]: c.answers.weightKg } : st.lastWeight,
        chats: c.risk.emergency
          ? { ...st.chats, [p.id]: [...st.chats[p.id], { from: "system", text: c.draftReply, day }] }
          : st.chats,
      }));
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

  function send(text: string, voice?: boolean) {
    const p = s.patients.find((x) => x.id === s.selected)!;
    const day = Math.max(s.day, 1);
    const msg: ChatMsg = { from: "patient", text, day, ...(voice && { voice }) };
    push(p.id, msg);
    checkIn(p, day, text, s.chats[p.id], s.lastWeight[p.id]);
  }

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
        const c = companionAlert(p, day, out.flag, out.noteForNurse ?? "Raised from companion chat.", out.nurseMessage ?? "");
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
  const latest = (id: string) => s.items.filter((i) => i.checkIn.patientId === id).at(-1)?.checkIn.risk.level;
  // one count per patient, by their latest check-in
  const tally = (["red", "amber", "green"] as const).map((l) => [l, s.patients.filter((p) => latest(p.id) === l).length] as const);
  const reading = s.patients.filter((p) => busy[p.id]);
  const anyBusy = Object.values(busy).some(Boolean);

  function fall() {
    const day = Math.max(s.day, 1);
    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const text = FALL_MESSAGE[selected.language] ?? FALL_MESSAGE.en;
    const c: CheckIn = {
      patientId: selected.id,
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
      items: [...st.items, { key: `${selected.id}-fall-${Date.now()}`, checkIn: c }],
      chats: { ...st.chats, [selected.id]: [...st.chats[selected.id], { from: "system", text, day }] },
    }));
  }

  return (
    <>
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-10 focus:rounded focus:bg-chalk focus:px-4 focus:py-2 focus:text-glass">
      Skip to content
    </a>
    <main id="main" className="mx-auto max-w-[1360px] px-5 py-4 md:px-8">
      <nav aria-label="Site" className="mb-5 flex items-center justify-between text-[15px]">
        <Link href="/" className="group -m-2 flex items-center gap-2.5 p-2 text-lg font-bold">
          <svg viewBox="0 0 24 24" className="size-6 origin-left text-mred transition-transform duration-150 group-hover:scale-x-125" aria-hidden>
            <path d="M3 12 H8 L10 7 L13 17 L15 12 H21" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Homeward
        </Link>
        <p className="text-chalk-dim">Live demo with synthetic patients</p>
      </nav>
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-tape pb-5">
        <div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            {s.day === 0 ? "Discharged today" : `Day ${s.day} after discharge`}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={advance}
            disabled={anyBusy}
            className="rounded-md bg-chalk px-5 py-3 font-bold text-glass transition-[transform,opacity,background-color] duration-100 hover:bg-white active:scale-[0.97] disabled:opacity-40"
          >
            {s.day === 0 ? "Start day 1 check-ins" : `Advance to day ${s.day + 1}`}
          </button>
          <button
            onClick={() => {
              setS(fresh());
              setErrors([]);
            }}
            className="rounded-md border border-tape px-4 py-3 font-bold hover:bg-panel-2"
          >
            Reset demo
          </button>
        </div>
        <button
          onClick={importFhir}
          disabled={importing || s.patients.some((p) => p.id.startsWith("fhir-"))}
          className="-my-2 py-2 text-sm font-bold text-chalk underline decoration-tape underline-offset-4 hover:decoration-chalk disabled:text-chalk-dim disabled:no-underline"
        >
          {importing
            ? "Reading hospital records…"
            : s.patients.some((p) => p.id.startsWith("fhir-"))
              ? `Imported ${s.patients.filter((p) => p.id.startsWith("fhir-")).length} patients from the hospital record (FHIR)`
              : "Import patients from the hospital record (FHIR)"}
        </button>
      </header>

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

      <div className="mt-6 grid gap-8 lg:grid-cols-[380px_1fr]">
        <section aria-label="Patient phone" className="max-lg:order-2">
          <div className="mb-3 flex flex-wrap gap-1.5" role="tablist" aria-label="Choose patient">
            {s.patients.map((p) => (
              <button
                key={p.id}
                role="tab"
                aria-selected={p.id === selected.id}
                onClick={() => setS((st) => ({ ...st, selected: p.id }))}
                className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-bold transition-colors duration-150 ${p.id === selected.id ? "border-chalk bg-chalk text-glass" : "border-tape hover:bg-panel-2"}`}
              >
                {latest(p.id) && (
                  <span className={p.id === selected.id ? "" : TONE[latest(p.id)!]} aria-label={`latest: ${latest(p.id)}`}>
                    <StateMark state={latest(p.id)!} className="size-3.5" />
                  </span>
                )}
                {p.name.split(" ")[0]}
              </button>
            ))}
          </div>
          <PhonePanel
            patient={selected}
            mode={mode}
            onMode={setMode}
            messages={(mode === "care" ? s.chats : s.companion)[selected.id] ?? []}
            intro={mode === "companion" ? (COMPANION_GREETING[selected.language] ?? COMPANION_GREETING.en)(selected.name.split(" ")[0]) : undefined}
            busy={mode === "care" ? !!busy[selected.id] : companionBusy}
            onSend={mode === "care" ? send : talk}
          />
          <FallWatch key={selected.id} patientName={selected.name} onFall={fall} />
        </section>

        <section aria-label="Nurse queue" className="min-w-0 max-lg:order-1">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl font-bold">Nurse queue</h2>
            <ul className="flex gap-4 tabular-nums" aria-label="Open items by risk">
              {tally.map(([l, n]) => (
                <li key={l} className="flex items-center gap-1.5">
                  <StateMark state={l} className={`size-4 ${TONE[l]}`} />
                  <b>{n}</b> <span className="text-chalk-dim">{TALLY[l]}</span>
                </li>
              ))}
            </ul>
          </div>
          <NurseQueue
            items={s.items}
            patients={s.patients}
            reading={reading}
            onApprove={(key, reply) => update(key, reply ? { status: "approved", draftReply: reply } : { status: "approved" }, reply)}
            onEscalate={(key) => update(key, { status: "escalated" })}
          />
        </section>
      </div>
    </main>
    </>
  );
}
