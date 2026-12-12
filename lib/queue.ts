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
 * Items must be in arrival order. On track: green replies awaiting a send, only each patient's newest check-in
 * (an older "doing well" draft must never go out after a newer reply) and only if they have no open red item.
 * Needs you: anything open that is red, amber or escalated, plus a newest green held back by an open red. Sent: approved.
 */
export function groupQueue<T>(items: T[], get: (t: T) => CheckIn = self) {
  const sorted = sortQueue(items, get);
  const newest = new Map<string, T>();
  const openRed = new Set<string>();
  for (const t of items) {
    const c = get(t);
    const prev = newest.get(c.patientId);
    if (!prev || c.day >= get(prev).day) newest.set(c.patientId, t);
    if (c.status !== "approved" && c.risk.level === "red") openRed.add(c.patientId);
  }
  const readyGreen = (t: T) => get(t).status === "pending" && get(t).risk.level === "green" && newest.get(get(t).patientId) === t;
  return {
    needs: sorted.filter(
      (t) =>
        get(t).status !== "approved" &&
        (get(t).risk.level !== "green" || get(t).status === "escalated" || (readyGreen(t) && openRed.has(get(t).patientId))),
    ),
    onTrack: sorted.filter((t) => readyGreen(t) && !openRed.has(get(t).patientId)),
    sent: sorted.filter((t) => get(t).status === "approved"),
  };
}
