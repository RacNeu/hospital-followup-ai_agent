"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { TelegramLink } from "@/components/TelegramLink";
import { Translated } from "@/components/Translated";
import { addNote, because, clock, DAY, dayOf, firstName, midnight, NURSE, type Row } from "@/lib/care";
import { PLAN } from "@/lib/plan";
import { dailyQuestion, LANGUAGE_NAMES, telegramWelcome } from "@/lib/seed";
import { deliver, setTg, update, useTg } from "@/lib/store";
import { weightSeries } from "@/lib/trend";
import { Case, Facts } from "./Case";
import { WeightChart } from "./charts";
import { Avatar, Empty, field, Panel, recordNo, signed, stamp, Tag, useWard } from "./ui";

const TABS = ["Overview", "Vitals", "Check-ins", "Medication", "Care plan", "Clinical notes", "Messages"] as const;
type Tab = (typeof TABS)[number];

export function Profile() {
  const { id } = useParams<{ id: string }>();
  const { rows } = useWard();
  const row = rows.find((r) => r.patient.id === id);
  if (!row) {
    return (
      <div className="rounded-2xl bg-white p-8 ring-1 ring-line">
        <h1 className="text-2xl font-extrabold">No patient with this ID</h1>
        <p className="mt-2 text-dim">The sample may have been reset since this link was made.</p>
        <Link href="/nurse/patients" className="btn btn-sm mt-5">All patients</Link>
      </div>
    );
  }
  return <Record key={id} row={row} />;
}

function Record({ row }: { row: Row }) {
  const { care, now } = useWard();
  const [tab, setTab] = useState<Tab>("Overview");
  const p = row.patient;
  const items = care.items.filter((i) => i.checkIn.patientId === p.id);
  const dateOf = (day: number) => new Date(midnight(Date.parse(`${p.dischargeDate}T12:00`)) + day * DAY + DAY / 2).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const chart = <WeightChart points={weightSeries(p, items.map((i) => i.checkIn))} baseline={p.baselineWeightKg} dateOf={dateOf} />;
  const move = (e: React.KeyboardEvent) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    const next = TABS[(TABS.indexOf(tab) + d + TABS.length) % TABS.length];
    setTab(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  return (
    <div className="grid gap-5">
      <Link href="/nurse/patients" className="link justify-self-start text-[15px]">All patients</Link>
      <header className="rounded-2xl bg-white p-5 ring-1 ring-line sm:p-6">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Avatar name={p.name} className="size-16 text-2xl" />
          <div className="mr-auto">
            <h1 className="text-[28px] font-extrabold leading-tight tracking-[-0.025em]">{p.name}</h1>
            <p className="text-dim">{p.diagnosis}</p>
          </div>
          <Tag state={row.state}>{row.state === "booked" && row.call ? `Call at ${clock(row.call.due)}` : undefined}</Tag>
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-4 sm:grid-cols-3 lg:grid-cols-6">
          {([
            ["Record", recordNo(care, p)],
            ["Age", String(p.age)],
            ["Language", LANGUAGE_NAMES[p.language] ?? p.language],
            ["Home since", `${dateOf(0)}, ${dayOf(p, now)} days`],
            ["Nurse", NURSE],
            ["Phone", p.phone ?? "Not on file"],
          ] as const).map(([k, v]) => <div key={k}><dt className="text-sm text-dim">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
        </dl>
      </header>

      <div role="tablist" aria-label="Patient record" onKeyDown={move} className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {TABS.map((t) => (
          <button key={t} id={`tab-${t}`} role="tab" aria-selected={tab === t} aria-controls="panel" tabIndex={tab === t ? 0 : -1} onClick={() => setTab(t)} className="min-h-11 shrink-0 rounded-xl px-4 font-semibold text-dim hover:bg-white aria-selected:bg-navy aria-selected:text-white">
            {t}
          </button>
        ))}
      </div>

      <div id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === "Overview" && (
          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <Panel title="Now"><Case row={row} full={false} /></Panel>
            <div className="grid gap-5">
              <Panel title="Weight since discharge">{chart}</Panel>
              <Panel title="Timeline"><Timeline id={p.id} /></Panel>
            </div>
          </div>
        )}
        {tab === "Vitals" && (
          <Panel title="Weight since discharge">
            <p className="mb-4"><b className="text-[30px] font-extrabold tabular-nums">{row.kg.toFixed(1)} kg</b> <span className="text-dim">{signed(row.change)} kg since discharge at {p.baselineWeightKg.toFixed(1)} kg</span></p>
            {chart}
            <p className="mt-4 max-w-[60ch] text-[15px] text-dim">Patients weigh themselves at home. Blood pressure, pulse and oxygen are not collected, so none are shown here.</p>
          </Panel>
        )}
        {tab === "Check-ins" && (
          <Panel title="Every check-in and alert">
            {items.length === 0 ? <Empty>No check-in yet. The first one comes the morning after discharge.</Empty> : (
              <ul className="divide-y divide-line">
                {[...items].reverse().map((i) => (
                  <li key={i.key} className="grid gap-2 py-4 first:pt-0 md:grid-cols-[170px_minmax(0,1fr)_170px]">
                    <p className="font-semibold">{stamp(i.at, now)}</p>
                    <div className="grid gap-2">
                      <p>{because(i.checkIn.risk.reasons) || "Nothing to act on"}</p>
                      <Facts item={i} />
                      {i.checkIn.patientText && <p lang={p.language} className="text-dim">“{i.checkIn.patientText}”</p>}
                    </div>
                    <p className="text-[15px] text-dim md:text-right">{i.closed ? `${i.closed.how}, ${clock(i.closed.at)}` : i.checkIn.status === "approved" ? "Reply sent" : <b className="text-navy">Open</b>}</p>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
        {tab === "Medication" && (
          <Panel title="Medicines at discharge">
            {p.meds.length === 0 ? <Empty>No medicines on file.</Empty> : (
              <ul className="divide-y divide-line">
                {p.meds.map((m) => {
                  const missed = items.filter((i) => i.checkIn.answers.missedMeds.some((x) => x.toLowerCase().includes(m.name.split(" ")[0].toLowerCase())));
                  return (
                    <li key={m.name} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3.5 first:pt-0">
                      <p><b className="capitalize">{m.name}</b> {m.dose}, {m.schedule}{m.isDiuretic && <span className="text-dim"> (water pill)</span>}</p>
                      <p className={`text-[15px] ${missed.length ? "font-semibold text-amber-ink" : "text-dim"}`}>{missed.length ? `Missed: ${missed.map((i) => dateOf(i.checkIn.day)).join(", ")}` : "No missed dose reported"}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        )}
        {tab === "Care plan" && (
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <Panel title="What the patient was told">
              <ul className="divide-y divide-line">{PLAN.en.map(([t, d]) => <li key={t} className="py-3 first:pt-0"><b>{t}</b><p className="text-dim">{d}</p></li>)}</ul>
            </Panel>
            <div className="grid gap-5">
              <Panel title="Next visits">
                <ul className="grid gap-2">
                  {care.tasks.filter((t) => t.patientId === p.id && t.kind === "visit" && t.due > now).map((t) => <li key={t.id}><b>{t.title}</b>, {stamp(t.due, now)}</li>)}
                  {!care.tasks.some((t) => t.patientId === p.id && t.kind === "visit" && t.due > now) && <li className="text-dim">No visit booked.</li>}
                </ul>
              </Panel>
              <Panel title="Earlier conditions"><ul className="grid gap-1.5">{(p.history ?? ["None on file"]).map((h) => <li key={h}>{h}</li>)}</ul></Panel>
            </div>
          </div>
        )}
        {tab === "Clinical notes" && <Notes id={p.id} />}
        {tab === "Messages" && <Messages row={row} />}
      </div>
    </div>
  );
}

function Timeline({ id }: { id: string }) {
  const { care, now } = useWard();
  const p = care.patients.find((x) => x.id === id)!;
  const all = [
    { key: "home", at: Date.parse(`${p.dischargeDate}T12:00`), title: "Went home", text: `Weight ${p.baselineWeightKg.toFixed(1)} kg` },
    ...care.items.filter((i) => i.checkIn.patientId === id).map((i) => ({ key: i.key, at: i.at, title: i.via === "missed" ? "No reply" : i.via === "camera" ? "Home camera alert" : i.via === "chat" ? "Sent a message" : "Checked in", text: because(i.checkIn.risk.reasons) || "Nothing to act on" })),
    ...care.notes.filter((n) => n.patientId === id).map((n) => ({ key: n.id, at: n.at, title: `Note by ${n.by}`, text: n.text })),
  ].sort((a, b) => b.at - a.at);
  return (
    <ol className="relative ml-1.5 grid gap-4 border-l-2 border-line pl-5">
      {all.slice(0, 8).map((e) => (
        <li key={e.key} className="relative">
          <span aria-hidden className="absolute -left-[27px] top-1.5 size-3 rounded-full bg-teal ring-4 ring-white" />
          <p className="font-semibold">{e.title} <span className="text-[15px] font-normal text-dim">{stamp(e.at, now)}</span></p>
          <p className="text-[15px] text-dim">{e.text}</p>
        </li>
      ))}
    </ol>
  );
}

function Notes({ id }: { id: string }) {
  const { care, now } = useWard();
  const [text, setText] = useState("");
  const notes = care.notes.filter((n) => n.patientId === id).sort((a, b) => b.at - a.at);
  return (
    <Panel title="Clinical notes">
      <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) { update((c, t) => addNote(c, id, text.trim(), t)); setText(""); } }}>
        <label htmlFor="note" className="text-[15px] font-semibold">New note</label>
        <textarea id="note" rows={3} value={text} onChange={(e) => setText(e.target.value)} className={`${field} mt-1.5 block py-2.5`} />
        <button disabled={!text.trim()} className="btn btn-sm mt-3">Save note</button>
      </form>
      <ul className="mt-5 divide-y divide-line border-t border-line">
        {notes.map((n) => <li key={n.id} className="py-3.5"><p className="text-[15px] text-dim">{n.by}, {stamp(n.at, now)}</p><p className="mt-0.5 whitespace-pre-line">{n.text}</p></li>)}
        {notes.length === 0 && <li className="py-4 text-dim">No notes yet. Calls you record are added here too.</li>}
      </ul>
    </Panel>
  );
}

function Messages({ row }: { row: Row }) {
  const { care, now, readIn } = useWard();
  const p = row.patient;
  const tg = useTg();
  const chat = care.chats[p.id] ?? [];
  const FROM = { agent: "Automatic receipt", nurse: NURSE, system: "Fixed safety message", patient: p.name } as const;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Panel title={`Messages with ${firstName(p)}`}>
        {chat.length === 0 ? <Empty>No messages yet.</Empty> : (
          <ol className="grid gap-3">
            {chat.map((m, i) => (
              <li key={i} className={`max-w-[85%] rounded-2xl px-4 py-3 ${m.from === "patient" ? "bg-bg" : m.from === "system" ? "justify-self-end bg-alert-bg" : "justify-self-end bg-soft"}`}>
                <p className="text-sm text-dim">{FROM[m.from]}{m.at && `, ${stamp(m.at, now)}`}{m.voice && ", voice message"}</p>
                <p lang={m.lang ?? p.language} className="whitespace-pre-line">{m.text}</p>
                <Translated text={m.text} from={m.lang ?? p.language} to={readIn} className="mt-2 border-t border-navy/10 pt-2 text-[15px]" />
              </li>
            ))}
          </ol>
        )}
      </Panel>
      <Panel title="Phone link (demo)">
        <p className="mb-3 text-[15px] text-dim">Let a real phone play {firstName(p)} over Telegram.</p>
        <TelegramLink
          patient={p}
          tg={tg}
          tgName={care.patients.find((x) => x.id === tg?.patientId)?.name ?? ""}
          onLinked={(t) => { setTg(t); deliver(p.id, `${telegramWelcome(p)}\n\n${dailyQuestion(p)}`); }}
          onDisconnect={() => setTg(null)}
        />
      </Panel>
    </div>
  );
}
