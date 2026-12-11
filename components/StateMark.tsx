// Every triage state has a drawn shape, so colour is never the only signal: tick, triangle, circle.
export function StateMark({
  state,
  className = "size-5",
  animate = false,
  style,
}: {
  state: "red" | "amber" | "green";
  className?: string;
  animate?: boolean;
  style?: React.CSSProperties;
}) {
  const d = state === "green" ? "M3 11 L8 16 L17 4" : state === "amber" ? "M10 3 L18 17 L2 17 Z" : "M10 2 A8 8 0 1 1 9.9 2";
  return (
    <svg viewBox="0 0 20 20" className={`shrink-0 ${className}`} aria-hidden>
      <path
        className={animate ? "mark" : undefined}
        style={style}
        pathLength={1}
        d={d}
        fill="none"
        stroke="currentColor"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
