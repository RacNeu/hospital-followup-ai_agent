import type { CheckIn } from "./types";

const LEVEL = { red: 0, amber: 1, green: 2 } as const;
const self = (x: unknown) => x as CheckIn;

/** Nurse queue order: unresolved first (approved last), then emergencies, then red > amber > green, then newest day. */
export function sortQueue<T>(items: T[], get: (t: T) => CheckIn = self): T[] {
  return [...items].sort((x, y) => {
    const a = get(x), b = get(y);
    return (
      Number(a.status === "approved") - Number(b.status === "approved") ||
      Number(b.risk.emergency) - Number(a.risk.emergency) ||
      LEVEL[a.risk.level] - LEVEL[b.risk.level] ||
      b.day - a.day
    );
  });
}

/**
 * Needs you: anything red/amber or escalated. On track: green replies awaiting a send, newest check-in per patient only
 * (an older "doing well" draft must never go out after a newer reply). Sent: approved.
 */
export function groupQueue<T>(items: T[], get: (t: T) => CheckIn = self) {
  const sorted = sortQueue(items, get);
  const newest = new Map<string, number>();
  for (const t of items) newest.set(get(t).patientId, Math.max(newest.get(get(t).patientId) ?? 0, get(t).day));
  return {
    needs: sorted.filter((t) => get(t).status !== "approved" && (get(t).risk.level !== "green" || get(t).status === "escalated")),
    onTrack: sorted.filter((t) => get(t).status === "pending" && get(t).risk.level === "green" && get(t).day === newest.get(get(t).patientId)),
    sent: sorted.filter((t) => get(t).status === "approved"),
  };
}
