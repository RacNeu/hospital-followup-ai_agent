"use client";
import { useEffect, useState } from "react";
import { NurseQueue } from "@/components/NurseQueue";
import { FallWatch } from "@/components/FallWatch";
import { PhonePanel } from "@/components/PhonePanel";
import { dailyQuestion, EMPTY_ANSWERS, FALL_MESSAGE, seedPatients } from "@/lib/seed";
import { missedCheckIn } from "@/lib/trend";
import type { ChatMsg, CheckIn, Patient } from "@/lib/types";

type Item = { key: string; checkIn: CheckIn };
type State = {
  day: number;
  patients: Patient[];
  chats: Record<string, ChatMsg[]>;
  items: Item[];
  lastWeight: Record<string, number | null>;
  selected: string;
};

const STORAGE_KEY = "followup-demo-v1";
const DOT = { red: "bg-red", amber: "bg-amber", green: "bg-green" } as const;
const TALLY = { red: "call today", amber: "to watch", green: "on track" } as const;
const fresh = (): State => ({
  day: 0,
  patients: seedPatients,
  chats: Object.fromEntries(seedPatients.map((p) => [p.id, []])),
  items: [],
  lastWeight: Object.fromEntries(seedPatients.map((p) => [p.id, p.baselineWeightKg])),
  selected: seedPatients[0].id,
});

export default function Home() {
  const [s, setS] = useState<State>(fresh);
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<{ text: string; retry: () => void }[]>([]);
  const [loaded, setLoaded] = useState(false);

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
  const openItems = s.items.filter((i) => i.checkIn.status !== "approved").map((i) => i.checkIn);
  const tally = (["red", "amber", "green"] as const).map((l) => [l, openItems.filter((c) => c.risk.level === l).length] as const);
  const latest = (id: string) => s.items.filter((i) => i.checkIn.patientId === id).at(-1)?.checkIn.risk.level;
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
    <main className="mx-auto max-w-[1280px] px-5 py-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <p className="font-bold text-care">Homeward · heart-failure follow-up</p>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            {s.day === 0 ? "Discharged today" : `Day ${s.day} after discharge`}
          </h1>
        </div>
        <div className="flex gap-2">
          <button
            onClick={advance}
            disabled={anyBusy}
            className="rounded-lg bg-ink px-5 py-3 font-bold text-white transition-[transform,opacity] duration-100 active:scale-[0.97] disabled:opacity-40"
          >
            {s.day === 0 ? "Start day 1 check-ins" : `Advance to day ${s.day + 1}`}
          </button>
          <button
            onClick={() => {
              setS(fresh());
              setErrors([]);
            }}
            className="rounded-lg border border-line bg-white px-4 py-3 font-bold"
          >
            Reset demo
          </button>
        </div>
      </header>

      {errors.length > 0 && (
        <div role="alert" className="mt-4 rounded-lg border border-red bg-white p-3 text-red">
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
        <section aria-label="Patient phone">
          <div className="mb-3 flex gap-1.5" role="tablist" aria-label="Choose patient">
            {s.patients.map((p) => (
              <button
                key={p.id}
                role="tab"
                aria-selected={p.id === selected.id}
                onClick={() => setS((st) => ({ ...st, selected: p.id }))}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold ${p.id === selected.id ? "bg-ink text-white" : "bg-white"}`}
              >
                {latest(p.id) && <span className={`size-2 rounded-full ${DOT[latest(p.id)!]}`} aria-label={`latest: ${latest(p.id)}`} />}
                {p.name.split(" ")[0]}
              </button>
            ))}
          </div>
          <PhonePanel patient={selected} messages={s.chats[selected.id] ?? []} busy={!!busy[selected.id]} onSend={send} />
          <FallWatch key={selected.id} patientName={selected.name} onFall={fall} />
        </section>

        <section aria-label="Nurse queue" className="min-w-0">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-2xl font-bold">Nurse queue</h2>
            <ul className="flex gap-4 tabular-nums" aria-label="Open items by risk">
              {tally.map(([l, n]) => (
                <li key={l} className="flex items-center gap-1.5">
                  <span className={`h-4 w-1.5 rounded-sm ${DOT[l]}`} aria-hidden />
                  <b>{n}</b> <span className="text-muted">{TALLY[l]}</span>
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
  );
}
