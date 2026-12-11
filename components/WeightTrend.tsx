import type { WeightPoint } from "@/lib/trend";

const W = 168, H = 44, PAD = 4;

/** Weight since discharge with the "call us" line at discharge weight + 2 kg. */
export function WeightTrend({ points, baseline }: { points: WeightPoint[]; baseline: number }) {
  if (points.length < 2) return null;
  const limit = baseline + 2;
  const kgs = points.map((p) => p.kg);
  const lo = Math.min(...kgs, baseline) - 0.5;
  const hi = Math.max(...kgs, limit) + 0.5;
  const maxDay = Math.max(...points.map((p) => p.day), 1);
  const x = (d: number) => PAD + (d / maxDay) * (W - PAD * 2);
  const y = (kg: number) => PAD + ((hi - kg) / (hi - lo)) * (H - PAD * 2);
  const last = points.at(-1)!;
  const delta = last.kg - baseline;
  const over = last.kg >= limit;

  return (
    <figure className="flex items-center gap-3">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Weight ${last.kg} kg on day ${last.day}, ${delta >= 0 ? "+" : ""}${delta.toFixed(1)} kg since discharge`}>
        <line x1={PAD} x2={W - PAD} y1={y(limit)} y2={y(limit)} stroke="var(--color-mred)" strokeDasharray="3 3" strokeWidth={1} />
        <polyline
          points={points.map((p) => `${x(p.day)},${y(p.kg)}`).join(" ")}
          fill="none"
          stroke="var(--color-chalk)"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p) => (
          <circle key={p.day} cx={x(p.day)} cy={y(p.kg)} r={p === last ? 3.5 : 2} fill={p === last && over ? "var(--color-mred)" : "var(--color-chalk)"} />
        ))}
      </svg>
      <figcaption className="text-sm tabular-nums leading-tight">
        <b className={over ? "text-mred" : ""}>
          <span className="font-marker text-xl font-normal">{last.kg.toFixed(1)}</span> kg
        </b>
        <span className="block text-chalk-dim">
          {delta >= 0 ? "+" : "−"}
          {Math.abs(delta).toFixed(1)} since discharge
        </span>
      </figcaption>
    </figure>
  );
}
