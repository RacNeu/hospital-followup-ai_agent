export type Point = { x: number; y: number }; // MediaPipe normalized coords, y grows downward
export type FallState = "none" | "ok" | "down" | "fall";

const L_SHOULDER = 11, R_SHOULDER = 12, L_HIP = 23, R_HIP = 24;

/**
 * Rule-based fall detector over MediaPipe pose landmarks: a fast drop of the torso
 * followed by the torso lying horizontal for holdMs. No training needed.
 * shortcut: single-person, camera roughly side-on; upgrade to a trained classifier with real fall data.
 */
export class FallDetector {
  private history: { t: number; y: number }[] = [];
  private since: number | null = null;
  private reported = false;

  constructor(
    private opts: { holdMs?: number; dropWindowMs?: number; minDrop?: number; lyingDeg?: number; uprightDeg?: number } = {},
  ) {}

  update(t: number, pts: Point[] | null): FallState {
    if (!pts || pts.length < 25) return "none";
    const { holdMs = 3000, dropWindowMs = 1000, minDrop = 0.2, lyingDeg = 55, uprightDeg = 35 } = this.opts;
    const sh = mid(pts[L_SHOULDER], pts[R_SHOULDER]);
    const hip = mid(pts[L_HIP], pts[R_HIP]);
    const centerY = (sh.y + hip.y) / 2;
    const angle = (Math.atan2(Math.abs(hip.x - sh.x), Math.abs(hip.y - sh.y)) * 180) / Math.PI; // 0 = upright

    this.history = this.history.filter((h) => t - h.t <= dropWindowMs);
    const drop = this.history.length ? centerY - Math.min(...this.history.map((h) => h.y)) : 0;
    this.history.push({ t, y: centerY });

    if (angle >= lyingDeg) {
      if (this.since === null && drop >= minDrop) this.since = t;
      if (this.since === null) return "ok";
      if (!this.reported && t - this.since >= holdMs) {
        this.reported = true;
        return "fall";
      }
      return "down";
    }
    if (angle < uprightDeg) {
      this.since = null;
      this.reported = false;
    }
    return "ok";
  }
}

const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
