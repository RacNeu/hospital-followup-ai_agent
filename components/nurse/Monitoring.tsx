"use client";
import { useState } from "react";
import { FallWatch, type Shown } from "@/components/FallWatch";
import { cameraFall } from "@/lib/store";
import { Facts } from "./Case";
import { field, signed, stamp, Tag, useWard } from "./ui";

/** The home camera. Only a patient who agreed is watched, and only the alert leaves the device. */
export function Monitoring() {
  const { rows, care, now, open } = useWard();
  const [id, setId] = useState("maria");
  const [state, setState] = useState<Shown>("off");
  const row = rows.find((r) => r.patient.id === id) ?? rows[0];
  const p = row.patient;
  const watching = state !== "off" && state !== "lost";
  const last = care.items.filter((i) => i.checkIn.patientId === p.id && i.checkIn.answers.weightKg !== null).at(-1);

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.025em]">Home monitoring</h1>
          <p className="mt-1 text-dim">Fall detection for patients who agreed to a camera at home.</p>
        </div>
        <label className="w-full max-w-[260px] text-[15px] font-semibold">
          Patient
          <select value={p.id} disabled={watching} onChange={(e) => setId(e.target.value)} className={`${field} mt-1 font-normal disabled:text-dim`}>
            {care.patients.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
      </div>
      <FallWatch key={p.id} patientName={p.name} onFall={() => cameraFall(p)} onState={setState} onOpenQueue={() => open(p.id)}>
        <div>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-bold">{p.name}</h2>
            <Tag state={row.state} />
          </div>
          <dl className="mt-3 divide-y divide-line border-y border-line text-[15px]">
            {([
              ["Camera", state === "loading" ? "Starting" : watching ? "On, in this browser" : "Off"],
              ["Last weight", last ? `${last.checkIn.answers.weightKg!.toFixed(1)} kg, ${signed(row.change)} since discharge` : "None yet"],
              ["Weighed", last ? stamp(last.at, now) : "None yet"],
              ["Phone", p.phone ?? "Not on file"],
            ] as const).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4 py-2"><dt className="text-dim">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>
            ))}
          </dl>
          {last && <div className="mt-3"><Facts item={last} /></div>}
          <button onClick={() => open(p.id)} className="btn btn-sm btn-line mt-4">Call or message</button>
        </div>
      </FallWatch>
    </div>
  );
}
