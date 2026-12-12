"use client";
import { useState } from "react";
import { translateText } from "@/components/Translated";
import { clock, firstName, helloAt, noHello, type Row } from "@/lib/care";
import { fixedTranslation, HELLO, LANGUAGE_NAMES } from "@/lib/seed";
import { greet } from "@/lib/store";
import { isUnchanged, LANGS, numbersKept, type Lang } from "@/lib/translate";
import { Avatar, Empty, field, Sheet, useWard } from "./ui";

/** One short message to everyone who is not urgent, each patient in their own language. */
export function HelloButton() {
  const [on, setOn] = useState(false);
  return (
    <>
      <button onClick={() => setOn(true)} className="btn btn-sm btn-line">Send daily check-in</button>
      {on && <Sheet title="Daily check-in message" onClose={() => setOn(false)}><HelloForm /></Sheet>}
    </>
  );
}

const people = (n: number) => `${n} ${n === 1 ? "patient" : "patients"}`;

function HelloForm() {
  const { care, now, rows, readIn, open } = useWard();
  const writeIn = readIn in HELLO ? readIn : "en";
  const can = rows.filter((r) => !noHello(r));
  const urgent = rows.filter(noHello);
  const waiting = (r: Row) => !r.checkedInToday && !helloAt(care, r.patient.id, now);
  const [text, setText] = useState(HELLO[writeIn]);
  const [ids, setIds] = useState(() => can.filter(waiting).map((r) => r.patient.id));
  const [made, setMade] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  const [sent, setSent] = useState<string[] | null>(null);

  const msg = text.trim();
  const chosen = can.filter((r) => ids.includes(r.patient.id)); // someone who turned urgent meanwhile drops out
  const version = (lang: string) => (lang === writeIn ? msg : (fixedTranslation(msg, lang) ?? made[`${lang}|${msg}`]));
  const langs = [...new Set(chosen.map((r) => r.patient.language))];
  const missing = langs.filter((l) => !version(l));
  const nameOf = (l: string) => LANGUAGE_NAMES[l] ?? l;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!msg || !chosen.length || state === "busy") return;
    if (!missing.length) return setSent(greet(chosen.map((r) => ({ id: r.patient.id, text: version(r.patient.language)! }))));
    setState("busy");
    try {
      const out = await Promise.all(missing.map(async (l) => [`${l}|${msg}`, await translateText(msg, l as Lang)] as const));
      setMade((m) => ({ ...m, ...Object.fromEntries(out) }));
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  if (sent) {
    return (
      <div role="status" className="mt-2 rounded-xl bg-soft px-4 py-3.5">
        <p className="font-bold">Sent to {people(sent.length)}</p>
        <p className="mt-1">{sent.map((id) => firstName(care.patients.find((p) => p.id === id)!)).join(", ")}</p>
        <p className="mt-2 text-[15px]">When they answer, it counts as today’s check-in and shows in your queue.</p>
      </div>
    );
  }

  const quick = (label: string, list: Row[]) => {
    const on = list.length === chosen.length && list.every((r) => chosen.includes(r));
    return <button type="button" aria-pressed={on} onClick={() => setIds(list.map((r) => r.patient.id))} className="min-h-10 rounded-xl bg-bg px-3.5 text-[15px] font-semibold hover:bg-soft aria-pressed:bg-navy aria-pressed:text-white">{label}</button>;
  };
  return (
    <form onSubmit={submit} className="grid gap-6 pt-1">
      <div>
        <label htmlFor="hello" className="font-bold">Your message, in {LANGS[writeIn]}</label>
        <textarea id="hello" lang={writeIn} rows={2} maxLength={500} value={text} onChange={(e) => (setText(e.target.value), setState("idle"))} className={`${field} mt-1.5 block py-2.5 leading-normal`} />
      </div>

      <fieldset>
        <legend className="font-bold">Who gets it</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {quick("Not checked in yet", can.filter(waiting))}
          {quick("Everyone", can)}
          {quick("Nobody", [])}
        </div>
        {can.length === 0 ? <div className="mt-3"><Empty>Every patient needs a call right now.</Empty></div> : (
          <ul className="mt-2 divide-y divide-line">
            {can.map((r) => {
              const p = r.patient;
              const at = helloAt(care, p.id, now);
              return (
                <li key={p.id}>
                  <label className="-mx-2 flex min-h-14 cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-bg">
                    <input type="checkbox" checked={ids.includes(p.id)} onChange={() => setIds(ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id])} className="size-5 shrink-0 accent-teal" />
                    <Avatar name={p.name} className="size-9 text-sm" />
                    <span className="min-w-0"><b className="block leading-snug">{p.name}</b><span className="text-[15px] text-dim">{nameOf(p.language)}. {r.checkedInToday ? "Checked in today" : at ? `Message sent at ${clock(at)}` : "Not checked in yet"}</span></span>
                  </label>
                </li>
              );
            })}
          </ul>
        )}
      </fieldset>

      {urgent.length > 0 && (
        <section aria-labelledby="hello-no">
          <h3 id="hello-no" className="font-bold">Not in this message</h3>
          <ul className="mt-2 grid gap-2">
            {urgent.map((r) => (
              <li key={r.patient.id} className="flex items-center gap-3 rounded-xl bg-alert-bg px-3.5 py-2.5">
                <span className="mr-auto"><b className="block leading-snug">{r.patient.name}</b><span className="text-[15px]">{noHello(r)}</span></span>
                <button type="button" onClick={() => open(r.patient.id)} className="btn btn-sm btn-line">Open<span className="sr-only"> {r.patient.name}</span></button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {msg && langs.length > 0 && (
        <section aria-labelledby="hello-read">
          <h3 id="hello-read" className="font-bold">What they will read</h3>
          <dl className="mt-2 grid gap-3 rounded-xl bg-bg px-4 py-3">
            {langs.map((l) => {
              const v = version(l);
              return (
                <div key={l}>
                  <dt className="text-[15px] text-dim">{nameOf(l)}, {people(chosen.filter((r) => r.patient.language === l).length)}{v && l !== writeIn && (fixedTranslation(msg, l) ? ", approved text" : ", machine translation")}</dt>
                  <dd lang={v ? l : undefined}>{v ?? "Not translated yet."}</dd>
                  {v && l !== writeIn && isUnchanged(msg, v) && <dd className="text-[15px] font-semibold text-amber-ink">This came back unchanged. Check it before you send.</dd>}
                  {v && !numbersKept(msg, v) && <dd className="text-[15px] font-semibold text-amber-ink">A number differs from your message. Check it before you send.</dd>}
                </div>
              );
            })}
          </dl>
        </section>
      )}

      <div>
        {state === "failed" && <p role="alert" className="mb-2 text-[15px] text-alert-ink">The translation did not work. Nothing was sent. Try again in a moment.</p>}
        <button disabled={!msg || !chosen.length || state === "busy"} className="btn w-full">
          {state === "busy" ? "Translating…" : !chosen.length ? "Choose at least one patient" : missing.length ? `Translate to ${missing.map(nameOf).join(" and ")}` : `Send to ${people(chosen.length)}`}
        </button>
      </div>
    </form>
  );
}
