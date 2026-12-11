import type { CheckIn } from "./types";

const LEVEL = { red: 0, amber: 1, green: 2 } as const;

/** Nurse queue order: unresolved first (approved last), then red > amber > green, then newest day. */
export function sortQueue(items: CheckIn[]): CheckIn[] {
  return [...items].sort(
    (a, b) =>
      Number(a.status === "approved") - Number(b.status === "approved") ||
      LEVEL[a.risk.level] - LEVEL[b.risk.level] ||
      b.day - a.day,
  );
}
