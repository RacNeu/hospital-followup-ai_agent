"use client";
import { useEffect, useState } from "react";
import { fixedTranslation } from "@/lib/seed";
import { isUnchanged, LANGS, numbersKept, type Lang } from "@/lib/translate";

const cache = new Map<string, Promise<string>>();
let waiting: { text: string; to: Lang; resolve: (s: string) => void; reject: (e: Error) => void }[] = [];

async function flush() {
  const batch = waiting;
  waiting = [];
  for (const to of new Set(batch.map((b) => b.to))) {
    const all = batch.filter((b) => b.to === to);
    for (let i = 0; i < all.length; i += 40) {
      const jobs = all.slice(i, i + 40);
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ texts: jobs.map((j) => j.text), to }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
        jobs.forEach((j, n) => j.resolve(data.translations[n]));
      } catch (e) {
        jobs.forEach((j) => j.reject(e instanceof Error ? e : new Error("Translation failed")));
      }
    }
  }
}

/** Everything asked for within 50 ms goes out as one request; results are kept until the page reloads. */
export function translateText(text: string, to: Lang): Promise<string> {
  const key = `${to}|${text}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const p = new Promise<string>((resolve, reject) => {
    if (waiting.length === 0) setTimeout(flush, 50);
    waiting.push({ text, to, resolve, reject });
  });
  cache.set(key, p);
  p.catch(() => cache.delete(key));
  return p;
}

/** A machine translation shown under its original. Renders nothing when the text is already in the reader's language. */
export function Translated({ text, from, to, className = "", noteClass = "text-chalk-dim", warnClass = "text-mamber" }: {
  text: string;
  from: string;
  to: Lang;
  className?: string;
  noteClass?: string;
  warnClass?: string;
}) {
  const [got, setGot] = useState<{ key: string; out?: string; failed?: boolean }>({ key: "" });
  const [attempt, setAttempt] = useState(0);
  const key = `${to}|${text}`;
  const fixed = from === to ? undefined : fixedTranslation(text, to);
  const skip = from === to || !text.trim() || !!fixed;

  useEffect(() => {
    if (skip) return;
    let live = true;
    translateText(text, to).then(
      (out) => live && setGot({ key, out }),
      () => live && setGot({ key, failed: true }),
    );
    return () => {
      live = false;
    };
  }, [key, skip, attempt, text, to]);

  if (fixed) {
    return (
      <div className={className}>
        <p lang={to}>{fixed}</p>
        <p className={`mt-0.5 text-sm ${noteClass}`}>{LANGS[to]}, approved fixed text</p>
      </div>
    );
  }
  if (skip) return null;
  const now = got.key === key ? got : null;
  if (now?.failed) {
    return (
      <p className={`text-sm ${noteClass} ${className}`}>
        Could not translate this.{" "}
        <button type="button" onClick={() => { setGot({ key: "" }); setAttempt((a) => a + 1); }} className="font-bold underline underline-offset-2">
          Try again
        </button>
      </p>
    );
  }
  if (!now?.out) return <p className={`text-sm ${noteClass} ${className}`} aria-busy="true">Translating to {LANGS[to]}…</p>;
  if (isUnchanged(text, now.out)) {
    return <p className={`text-sm ${noteClass} ${className}`}>Not translated. This may already be in {LANGS[to]}.</p>;
  }
  return (
    <div className={className}>
      <p lang={to} dir="auto">{now.out}</p>
      <p className={`mt-0.5 text-sm ${noteClass}`}>{LANGS[to]}, machine translation</p>
      {!numbersKept(text, now.out) && (
        <p className={`mt-0.5 text-sm font-bold ${warnClass}`}>A number differs from the original. Check it before you act.</p>
      )}
    </div>
  );
}
