export type Point = { x: number; y: number; visibility?: number }; // MediaPipe normalized coords, y grows downward
export type FallState = "none" | "ok" | "down" | "fall";

const L_SHOULDER = 11, R_SHOULDER = 12, L_HIP = 23, R_HIP = 24;

type Sample = { t: number; sh: number; hip: number; torso: number };

/**
 * Rule-based fall detector over MediaPipe pose landmarks. Distances are measured in torso lengths, so it works the same
 * near and far. A fall is the shoulders and hips both going down fast, in any direction, and the person then not getting
 * up for holdMs. Someone who drops out of the picture still counts: a laptop on a desk cannot see the floor close by.
 * shortcut: one person, hand-set limits tried on simulated movement; upgrade to a classifier trained on real falls.
 */
export class FallDetector {
  private history: Sample[] = [];
  private fell: { t: number; top: number; torso: number } | null = null; // where the shoulders were before the drop
  private upSince: number | null = null;
  private reported = false;

  constructor(private opts: { holdMs?: number; windowMs?: number; aspect?: number } = {}) {}

  update(t: number, pts: Point[] | null): FallState {
    const { holdMs = 3000, windowMs = 1500, aspect = 16 / 9 } = this.opts;
    const seen = !!pts && pts.length >= 25 && Math.max(pts[L_SHOULDER].visibility ?? 1, pts[R_SHOULDER].visibility ?? 1) >= 0.5;
    this.history = this.history.filter((h) => t - h.t <= windowMs);

    let now: Sample | undefined;
    let lean = 0; // degrees, 0 = upright
    if (seen) {
      const sh = mid(pts[L_SHOULDER], pts[R_SHOULDER]);
      const hip = mid(pts[L_HIP], pts[R_HIP]);
      const dx = (hip.x - sh.x) * aspect, dy = hip.y - sh.y; // the picture is wider than it is tall
      lean = (Math.atan2(Math.abs(dx), Math.abs(dy)) * 180) / Math.PI;
      now = { t, sh: sh.y, hip: hip.y, torso: Math.hypot(dx, dy) };
      this.history.push(now);
    }

    if (!this.fell) {
      const last = now ?? this.history.at(-1);
      if (last) {
        const top = this.history.reduce((a, b) => (b.sh < a.sh ? b : a));
        // walking up to the camera also moves the body in the picture, but makes it bigger
        const torso = Math.max(top.torso, last.torso, 0.02);
        const shoulders = (last.sh - top.sh) / torso;
        const hips = (last.hip - top.hip) / torso;
        const dropped = now
          ? // in simulated movement falls reach 1.42 / 0.72 or more; sitting down stays under 0.95 and bending under 0.3 at the hips
            (shoulders >= 1.37 && hips >= 0.65) || (lean >= 50 && shoulders >= 0.9 && hips >= 0.5)
          : shoulders >= 0.6 && hips >= 0.4 && last.sh > 0.5; // was on the way down when the picture lost them
        if (dropped) this.fell = { t: last.t, top: top.sh, torso };
      }
      if (!this.fell) return seen ? "ok" : "none";
    }

    const back = now && now.sh <= this.fell.top + 0.6 * this.fell.torso;
    const sittingUp = now && this.reported && lean < 30; // helped up after the alert, even if only to a chair
    if (back || sittingUp) {
      this.upSince ??= t;
      if (t - this.upSince >= (back ? 400 : 3000)) {
        this.fell = this.upSince = null;
        this.reported = false;
        this.history = [now!];
        return "ok";
      }
    } else this.upSince = null;

    if (!this.reported && t - this.fell.t >= holdMs) {
      this.reported = true;
      return "fall";
    }
    return "down";
  }
}

const mid = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
