"use client";
import { useEffect, useState } from "react";
import { encode } from "uqr";
import { LANGUAGE_NAMES } from "@/lib/seed";
import type { Patient } from "@/lib/types";

/** One Telegram chat playing one patient. `link` is the server's signed proof; `after` is the last message already read. */
export type Tg = { patientId: string; link: string; after: number; name: string };

function Qr({ text }: { text: string }) {
  const { data, size } = encode(text);
  const path = data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label="QR code that opens the Telegram bot" className="size-36 shrink-0 rounded-md bg-white" shapeRendering="crispEdges">
      <path d={path} fill="#000" />
    </svg>
  );
}

export function TelegramLink({ patient, tg, tgName, down, hearing, onLinked, onDisconnect }: {
  patient: Patient;
  tg: Tg | null;
  tgName: string;
  down: boolean;
  hearing: boolean;
  onLinked: (tg: Tg) => void;
  onDisconnect: () => void;
}) {
  const [code, setCode] = useState<string | null>(null);
  const [bot, setBot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const first = patient.name.split(" ")[0];

  useEffect(() => {
    if (!code) return;
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      try {
        const res = await fetch("/api/telegram/poll", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
        const data = await res.json();
        if (!live) return;
        if (res.status === 503) return setError(data.error); // not configured: asking again will not help
        if (!res.ok) throw new Error(data.error);
        setError(null);
        setBot(data.bot);
        if (data.link) {
          setCode(null);
          return onLinked({ patientId: patient.id, link: data.link, after: data.after, name: data.name });
        }
      } catch (e) {
        if (!live) return;
        setError(e instanceof Error ? `${e.message}. Trying again.` : "Trying again.");
      }
      timer = setTimeout(ask, 2500);
    };
    ask();
    return () => {
      live = false;
      clearTimeout(timer);
    };
    // onLinked changes every render; the code is what starts and stops the asking
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, patient.id]);

  if (tg) {
    return (
      <div className="mb-3 rounded-md border border-tape bg-panel p-3 text-[15px]">
        <p>
          <b>{tg.name}</b> is answering as {tgName} on Telegram.{" "}
          <button onClick={onDisconnect} className="font-bold underline decoration-tape underline-offset-4 hover:decoration-chalk">
            Disconnect
          </button>
        </p>
        <p role="status" className={down ? "text-mamber" : "text-chalk-dim"}>{down ? "Telegram is not answering. Trying again." : hearing ? "Turning a voice message into text…" : ""}</p>
      </div>
    );
  }
  if (!code) {
    return (
      <button
        onClick={() => {
          setError(null);
          setCode(crypto.randomUUID().replaceAll("-", ""));
        }}
        className="mb-3 w-full rounded-md border border-tape px-4 py-2 font-bold hover:bg-panel-2"
      >
        Answer as {first} on Telegram
      </button>
    );
  }
  const url = bot && `https://t.me/${bot}?start=${code}`;
  return (
    <div className="mb-3 rounded-md border border-tape bg-panel p-3 text-[15px]">
      <div className="flex gap-3">
        {url ? <Qr text={url} /> : <div className="size-36 shrink-0 rounded-md bg-panel-2" />}
        <div>
          <p>
            Scan with your phone, or{" "}
            {url ? (
              <a href={url} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-4">
                open Telegram here
              </a>
            ) : (
              "wait for the link"
            )}
            . Then press <b>Start</b>.
          </p>
          <p role="status" className="mt-2 text-chalk-dim">{error ? "" : url ? "Waiting for Start…" : "Getting the code…"}</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-mred">{error}</p>}
      <p className="mt-2 text-sm text-chalk-dim">
        {patient.language !== "en" && `Messages to ${first} are in ${LANGUAGE_NAMES[patient.language] ?? patient.language}. `}
        Demo only: do not send real health information.
      </p>
      <button onClick={() => setCode(null)} className="mt-2 text-sm font-bold underline decoration-tape underline-offset-4 hover:decoration-chalk">
        Cancel
      </button>
    </div>
  );
}
