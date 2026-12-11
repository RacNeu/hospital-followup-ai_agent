import type { CheckIn } from "./types";

const LEVEL = { red: 0, amber: 1, green: 2 } as const;
const self = (x: unknown) => x as CheckIn;

/** Nurse queue order: unresolved first (approved last), then red > amber > green, then newest day. */
export function sortQueue<T>(items: T[], get: (t: T) => CheckIn = self): T[] {
  return [...items].sort((x, y) => {
    const a = get(x), b = get(y);
    return (
      Number(a.status === "approved") - Number(b.status === "approved") ||
      LEVEL[a.risk.level] - LEVEL[b.risk.level] ||
      b.day - a.day
    );
  });
}

/** Needs you: anything red/amber or escalated. On track: green replies awaiting a send. Sent: approved. */
export function groupQueue<T>(items: T[], get: (t: T) => CheckIn = self) {
  const sorted = sortQueue(items, get);
  return {
    needs: sorted.filter((t) => get(t).status !== "approved" && (get(t).risk.level !== "green" || get(t).status === "escalated")),
    onTrack: sorted.filter((t) => get(t).status === "pending" && get(t).risk.level === "green"),
    sent: sorted.filter((t) => get(t).status === "approved"),
  };
}
