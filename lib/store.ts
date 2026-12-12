"use client";
import { useEffect, useSyncExternalStore } from "react";
import { addItem, addPatients, answersHello, applyRead, bookCall, DAY, dayOf, firstName, formItem, isOpen, sayHello, sendReply, uid, type Care, type Item } from "./care";
import { companionAlert, detectCrisis, detectEmergency, type CompanionFlag } from "./companion";
import type { CompanionResult } from "./companion-agent";
import type { PatientLang } from "./pip/lines";
import { TEXT } from "./pip/text";
import { CRISIS_MESSAGE, EMERGENCY, EMPTY_ANSWERS, FALL_MESSAGE, fixedTranslation, RECEIVED } from "./seed";
import type { Answers, ChatMsg, CheckIn, Patient } from "./types";
import { nextDay, seedCare, thanks } from "./ward";

// Both apps read and write this one record in the browser, so a nurse tab and a patient tab stay in step.
// shortcut: it lives in this browser only. Two devices need a shared database and sign-in.

const KEY = "homeward-care-v1";
const TG = "homeward-telegram";
const listeners = new Set<() => void>();
let raw: string | null = null;
let care: Care | null = null;

const store = {
  get: (k: string) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set: (k: string, v: string | null) => {
    try {
      if (v === null) localStorage.removeItem(k);
      else localStorage.setItem(k, v);
    } catch {} // private mode: the page still works until it is closed
  },
};

function load(): Care {
  const saved = store.get(KEY);
  if (care && saved === raw) return care;
  if (saved) {
    try {
      care = JSON.parse(saved) as Care;
      raw = saved;
      return care;
    } catch {}
  }
  if (!care || saved === null) save(seedCare(Date.now()));
  return care!;
}
function save(next: Care) {
  care = next;
  raw = JSON.stringify(next);
  store.set(KEY, raw);
  raw = store.get(KEY); // null when the browser refuses to store: memory then counts as the saved copy
}
function subscribe(f: () => void) {
  const onStorage = (e: StorageEvent) => (e.key === null || e.key?.startsWith("homeward-")) && f();
  listeners.add(f);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", onStorage);
  };
}
const tell = () => listeners.forEach((f) => f());

export const clockNow = () => Date.now() + load().offset * DAY;
export function update(fn: (c: Care, now: number) => Care) {
  const c = load();
  save(fn(c, Date.now() + c.offset * DAY));
  tell();
}

/** The shared record; null until the browser has loaded it. */
export const useCare = () => useSyncExternalStore(subscribe, load, () => null);

// the demo clock, refreshed twice a minute
let minute = 0;
const ticking = new Set<() => void>();
const tick = () => {
  minute = Math.floor(clockNow() / 1000) * 1000;
  ticking.forEach((f) => f());
};
export function useNow(): number {
  useEffect(() => {
    tick();
    const t = setInterval(tick, 30_000);
    listeners.add(tick);
    window.addEventListener("storage", tick); // another tab may have skipped to tomorrow
    return () => {
      window.removeEventListener("storage", tick);
      clearInterval(t);
      listeners.delete(tick);
    };
  }, []);
  return useSyncExternalStore(
    (f) => {
      ticking.add(f);
      return () => ticking.delete(f);
    },
    () => minute || (minute = Math.floor(clockNow() / 1000) * 1000),
    () => 0,
  );
}

/** A small setting kept in this browser and shared between tabs. */
export function usePref(key: string, fallback: string): [string, (v: string | null) => void] {
  const full = `homeward-${key}`;
  const value = useSyncExternalStore(subscribe, () => store.get(full) ?? fallback, () => fallback);
  return [value, (v) => (store.set(full, v), tell())];
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? `HTTP ${res.status}`);
  return data as T;
}

/* ---------- problems the nurse should see ---------- */
export type Problem = { id: string; text: string; retry?: () => void };
let problems: Problem[] = [];
const NONE: Problem[] = [];
export const useProblems = () => useSyncExternalStore(subscribe, () => problems, () => NONE);
export const dismiss = (id: string) => ((problems = problems.filter((p) => p.id !== id)), tell());
export function report(text: string, retry?: () => void) {
  if (problems.some((p) => p.text === text)) return;
  problems = [...problems, { id: uid(), text, retry }];
  tell();
}

/* ---------- Telegram: a real phone playing one patient ---------- */
/** `link` is the server's signed proof; `after` is the last message already read. */
export type Tg = { patientId: string; link: string; after: number; name: string };
export const getTg = (): Tg | null => JSON.parse(store.get(TG) ?? "null");
export const setTg = (t: Tg | null) => (store.set(TG, t && JSON.stringify(t)), tell());
let tgRaw: string | null = null;
let tgNow: Tg | null = null;
export const useTg = () =>
  useSyncExternalStore(
    subscribe,
    () => {
      const r = store.get(TG);
      if (r !== tgRaw) {
        tgRaw = r;
        tgNow = r ? (JSON.parse(r) as Tg) : null;
      }
      return tgNow;
    },
    () => null,
  );

/** Also sends a message to the patient's real phone, when one is linked. */
export async function deliver(id: string, text: string) {
  const tg = getTg();
  if (tg?.patientId !== id) return;
  try {
    await post("/api/telegram/send", { link: tg.link, text });
  } catch (e) {
    report(`Not delivered on Telegram: "${text.slice(0, 60)}…" (${e instanceof Error ? e.message : "failed"})`, () => deliver(id, text));
  }
}
/** Sends whatever `change` added to this patient's care-team chat. */
function changeAndDeliver(id: string, change: (c: Care, now: number) => Care) {
  const before = load().chats[id]?.length ?? 0;
  update(change);
  for (const m of load().chats[id].slice(before)) if (m.from !== "patient") deliver(id, m.text);
}

/* ---------- what patients do ---------- */
const SIGNS: [keyof Answers, string][] = [
  ["breathlessLyingDown", "short of breath when lying down"],
  ["breathlessAtRest", "short of breath at rest"],
  ["chestPain", "chest pain"],
  ["fainted", "fainted"],
  ["dizziness", "dizzy"],
];
export function answersAsText(a: Answers): string {
  const signs = [...SIGNS.filter(([k]) => a[k] === true).map(([, t]) => t), ...(a.ankleSwelling === "worse" ? ["ankles more swollen"] : [])];
  return [
    a.weightKg !== null ? `Weight ${a.weightKg.toFixed(1)} kg.` : "No weight today.",
    signs.length ? `Ticked: ${signs.join(", ")}.` : "Ticked none of the listed symptoms.",
    a.missedMeds.length ? `Missed: ${a.missedMeds.join(", ")}.` : "Says all medicines were taken.",
  ].join(" ");
}

/** Asks the AI to read the patient's words and draft a reply. The check-in is already in the nurse's queue either way. */
export async function draftReply(key: string) {
  const c = load();
  const item = c.items.find((i) => i.key === key);
  const p = item && c.patients.find((x) => x.id === item.checkIn.patientId);
  if (!item || !p) return;
  const set = (draft: Item["draft"]) => update((x) => ({ ...x, items: x.items.map((i) => (i.key === key ? { ...i, draft } : i)) }));
  set("writing");
  try {
    const words = item.checkIn.patientText;
    const read = await post<CheckIn>("/api/checkin", {
      patient: p,
      day: item.checkIn.day,
      patientText: [item.via === "form" && answersAsText(item.checkIn.answers), words && `In their own words: ${words}`].filter(Boolean).join(" "),
      history: c.chats[p.id],
      prevWeightKg: null,
    });
    changeAndDeliver(p.id, (x, now) => applyRead(x, key, read, now));
  } catch {
    set("failed");
  }
}

/** Drafts that stopped because a page was closed or the AI was busy. Called once, when the nurse app opens. */
export function finishDrafts() {
  for (const i of load().items) if (i.draft && isOpen(i)) draftReply(i.key);
}

function arrive(p: Patient, item: Item) {
  // nothing to act on and nothing written: the fixed thank-you is the draft, so no AI is needed
  const plain = item.checkIn.risk.level === "green" && !item.checkIn.patientText;
  changeAndDeliver(p.id, (c) => addItem(c, plain ? { ...item, draft: undefined, checkIn: { ...item.checkIn, draftReply: thanks(p, item.checkIn.day) } } : item));
  if (!plain && !item.checkIn.risk.emergency) draftReply(item.key);
  return item;
}

/** The daily check-in from the patient app. Returns the item so the patient's screen knows at once if it is urgent. */
export function submitCheckIn(p: Patient, answers: Answers, words: string): Item {
  return arrive(p, formItem(load(), p, { ...answers, ...detectEmergency(words) }, words, clockNow()));
}

export function fromPhone(p: Patient, text: string, voice?: boolean) {
  const receipt = RECEIVED[p.language] ?? RECEIVED.en;
  update((c, now) => {
    const day = dayOf(p, now);
    return { ...c, chats: { ...c.chats, [p.id]: [...c.chats[p.id], { from: "patient", lang: p.language, text, day, at: now, ...(voice && { voice }) }, { from: "agent", lang: p.language, text: receipt, day, at: now }] } };
  });
  deliver(p.id, receipt);
  // read at once for the plain emergency signs, then by the AI
  arrive(p, { ...formItem(load(), p, { ...EMPTY_ANSWERS, ...detectEmergency(text) }, text, clockNow()), via: "message" });
}

/** Anything the patient writes to the nurse outside the daily check-in. Emergency signs get the fixed advice at once. */
export function tellNurse(p: Patient, text: string) {
  const signs = detectEmergency(text);
  const base = formItem(load(), p, { ...EMPTY_ANSWERS, ...signs, medQuestion: text }, text, clockNow());
  arrive(p, { ...base, via: "chat", checkIn: { ...base.checkIn, nurseSummary: signs ? "Written outside the daily check-in. Read the words below and call now." : "" } });
}
export function writeToNurse(p: Patient, text: string) {
  const checkIn = answersHello(load(), p.id, clockNow());
  update((c, now) => ({ ...c, chats: { ...c.chats, [p.id]: [...c.chats[p.id], { from: "patient", lang: p.language, text, at: now, day: dayOf(p, now) }] } }));
  if (checkIn) arrive(p, { ...formItem(load(), p, { ...EMPTY_ANSWERS, ...detectEmergency(text) }, text, clockNow()), via: "message" });
  else tellNurse(p, text);
}

/** The patient picks another language: drafts still waiting for the nurse follow. */
export function speakLanguage(id: string, language: string) {
  const c = load();
  if (c.patients.find((p) => p.id === id)?.language === language) return;
  const again: string[] = [];
  const items = c.items.map((i) => {
    if (i.checkIn.patientId !== id || !isOpen(i) || !i.checkIn.draftReply) return i;
    const fixed = fixedTranslation(i.checkIn.draftReply, language);
    if (!fixed) again.push(i.key);
    return fixed ? { ...i, checkIn: { ...i.checkIn, draftReply: fixed } } : i;
  });
  update((x) => ({ ...x, items, patients: x.patients.map((p) => (p.id === id ? { ...p, language } : p)) }));
  again.forEach(draftReply);
}

export type PipReply = { reply: string; flag: CompanionFlag | "emergency"; toNurse: boolean };
/** One turn of the chat with Pip. Medical questions and worries are passed to the nurse; a crisis or an emergency gets the fixed text. */
export async function talkToPip(p: Patient, text: string, voice?: boolean): Promise<PipReply> {
  const history = load().companion[p.id] ?? [];
  const add = (m: Omit<ChatMsg, "day" | "at">) =>
    update((c, now) => ({ ...c, companion: { ...c.companion, [p.id]: [...(c.companion[p.id] ?? []), { ...m, at: now, day: dayOf(p, now) }] } }));
  add({ from: "patient", text, ...(voice && { voice }) });
  if (detectEmergency(text) && !detectCrisis(text)) {
    const reply = EMERGENCY[p.language] ?? EMERGENCY.en;
    tellNurse(p, text);
    add({ from: "system", text: reply });
    return { reply, flag: "emergency", toNurse: true };
  }
  const alert = (flag: "crisis" | "distress", note: string, message: string) =>
    changeAndDeliver(p.id, (c, now) => addItem(c, { key: uid(), at: now, via: "chat", checkIn: { ...companionAlert(p, dayOf(p, now), flag, note, message), patientText: text } }));
  let r: CompanionResult;
  try {
    r = await post<CompanionResult>("/api/companion", { patient: p, history, text });
  } catch {
    // Pip cannot think right now. The words might matter, so a person gets them.
    const reply = detectCrisis(text) ? (CRISIS_MESSAGE[p.language] ?? CRISIS_MESSAGE.en) : TEXT[(p.language in TEXT ? p.language : "en") as PatientLang].pipDown;
    if (detectCrisis(text)) alert("crisis", `${firstName(p)} wrote this to Pip.`, "");
    else tellNurse(p, text);
    add({ from: detectCrisis(text) ? "system" : "agent", text: reply });
    return { reply, flag: detectCrisis(text) ? "crisis" : "clinical", toNurse: true };
  }
  add({ from: r.flag === "crisis" ? "system" : "agent", text: r.reply });
  if (r.flag === "crisis" || r.flag === "distress") alert(r.flag, r.noteForNurse ?? `${firstName(p)} may need a kind word.`, r.nurseMessage ?? "");
  if (r.flag === "clinical") tellNurse(p, text);
  return { reply: r.reply, flag: r.flag, toNurse: r.flag !== "none" };
}

/* ---------- what nurses do ---------- */
export const reply = (id: string, key: string, text: string) => changeAndDeliver(id, (c, now) => sendReply(c, key, text, now));
/** The daily check-in message, each patient in their own language. Returns who got it. */
export function greet(to: { id: string; text: string }[]): string[] {
  return to.filter(({ id, text }) => {
    const before = load().chats[id].length;
    changeAndDeliver(id, (c, now) => sayHello(c, id, text, now));
    return load().chats[id].length > before;
  }).map(({ id }) => id);
}
export const book = (id: string, due: number) => changeAndDeliver(id, (c, now) => bookCall(c, id, due, now));
export function cameraFall(p: Patient) {
  const text = FALL_MESSAGE[p.language] ?? FALL_MESSAGE.en;
  changeAndDeliver(p.id, (c, now) => {
    const base = formItem(c, p, EMPTY_ANSWERS, "", now);
    return addItem(c, {
      ...base,
      via: "camera",
      draft: undefined,
      checkIn: {
        ...base.checkIn,
        risk: { level: "red", emergency: true, reasons: ["Possible fall seen by the home camera"] },
        draftReply: text,
        nurseSummary: "The home camera saw a fast drop, then someone lying on the floor for more than 3 seconds. Call now.",
        status: "escalated",
      },
    });
  });
}

/** Adds patients from the hospital's records server (FHIR, synthetic data). */
export async function importFhir() {
  try {
    const res = await fetch("/api/fhir");
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
    update((c) => addPatients(c, data.patients as Patient[]));
  } catch (e) {
    report(`Hospital records import: ${e instanceof Error ? e.message : "failed"}`, importFhir);
  }
}

/* ---------- demo ---------- */
export const resetDemo = () => {
  setTg(null);
  // the patient app starts from its welcome again
  for (const k of Object.keys(localStorage)) if (/^homeward-(welcomed|taken|urgent)-/.test(k)) localStorage.removeItem(k);
  save(seedCare(Date.now()));
  tell();
};
export const tomorrow = () => update((c) => nextDay(c, Date.now(), store.get("homeward-me") ?? "maria"));
