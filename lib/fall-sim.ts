// Test helper only. Moves a simple 3D person through falls and everyday actions, and projects them through a 16:9 webcam.
// x: right, y: up, z: away from the camera. Units: metres, seconds.
export type P = { x: number; y: number; visibility?: number };
type V = [number, number, number];
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export type Body = { hip: V; up: V; right: V }; // up: hip to shoulder direction
export const TORSO = 0.5, SH = 0.18, HW = 0.12;

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k; // gravity: slow start, fast end
const unit = (v: V): V => { const n = Math.hypot(...v); return [v[0] / n, v[1] / n, v[2] / n]; };

/** hip height, lean angle (0 upright, 90 flat) and lean direction (degrees: 0 = sideways, 90 = away, -90 = toward the camera) */
export function body(x: number, z: number, hipY: number, lean: number, dir: number): Body {
  const l = (lean * Math.PI) / 180, d = (dir * Math.PI) / 180;
  const flat: V = [Math.cos(d), 0, Math.sin(d)];
  const up = unit([flat[0] * Math.sin(l), Math.cos(l), flat[2] * Math.sin(l)]);
  // shoulders run across the direction of the lean, so a sideways fall still faces the camera
  const r = Math.abs(Math.cos(d)) > 0.7 ? unit([up[1], -up[0], 0]) : ([1, 0, 0] as V);
  return { hip: [x, hipY, z], up, right: r };
}
export function joints(b: Body): Record<number, V> {
  const sh = add(b.hip, b.up, TORSO);
  return { 11: add(sh, b.right, SH), 12: add(sh, b.right, -SH), 23: add(b.hip, b.right, HW), 24: add(b.hip, b.right, -HW), 0: add(sh, b.up, 0.28) };
}
export type Cam = { h: number; tilt: number; hfov: number }; // height, degrees up, horizontal field of view
export function project(v: V, c: Cam): P {
  const t = (c.tilt * Math.PI) / 180, y = v[1] - c.h;
  const z = v[2] * Math.cos(t) + y * Math.sin(t), yy = y * Math.cos(t) - v[2] * Math.sin(t);
  const f = 0.5 / Math.tan((c.hfov * Math.PI) / 360);
  return { x: 0.5 + (f * v[0]) / z, y: 0.5 - ((f * yy) / z) * (16 / 9) };
}
export type Action = { name: string; fall: boolean; at: (t: number, z: number) => Body };
const move = (t: number, t0: number, d: number, e = (k: number) => k) => e(Math.min(1, Math.max(0, (t - t0) / d)));
const A = (name: string, fall: boolean, at: Action["at"]): Action => ({ name, fall, at });
// everything starts at t = 2 s, after standing still
export const actions: Action[] = [
  A("fall sideways", true, (t, z) => { const k = move(t, 2, 0.9, ease); return body(0, z, lerp(0.92, 0.15, k), 85 * k, 0); }),
  A("fall toward camera", true, (t, z) => { const k = move(t, 2, 0.9, ease); return body(0, z - 0.3 * k, lerp(0.92, 0.15, k), 85 * k, -90); }),
  A("fall away from camera", true, (t, z) => { const k = move(t, 2, 0.9, ease); return body(0, z + 0.3 * k, lerp(0.92, 0.15, k), 85 * k, 90); }),
  A("fall diagonally", true, (t, z) => { const k = move(t, 2, 0.9, ease); return body(0, z, lerp(0.92, 0.15, k), 85 * k, 50); }),
  A("collapse to sitting on floor", true, (t, z) => { const k = move(t, 2, 0.9, ease); return body(0, z, lerp(0.92, 0.12, k), 20 * k, 90); }),
  A("careful test fall, 1.4 s", true, (t, z) => { const k = move(t, 2, 1.4); return body(0, z, lerp(0.92, 0.15, k), 80 * k, 0); }),
  A("fall onto low bed", true, (t, z) => { const k = move(t, 2, 0.8, ease); return body(0, z, lerp(0.92, 0.5, k), 85 * k, 0); }),
  A("sit down on chair fast", false, (t, z) => { const k = move(t, 2, 0.7); return body(0, z, lerp(0.92, 0.47, k), 10 * k, 90); }),
  A("sit, then lie on bed slowly", false, (t, z) => { const a = move(t, 2, 1.2), b = move(t, 4.5, 2.5); return body(0, z, lerp(0.92, 0.5, a), 85 * b, 0); }),
  A("bend to pick something up, 5 s", false, (t, z) => { const k = move(t, 2, 0.7) - move(t, 7, 0.8); return body(0, z, 0.92 - 0.12 * k, 80 * k, -90); }),
  A("bend sideways, 5 s", false, (t, z) => { const k = move(t, 2, 0.7) - move(t, 7, 0.8); return body(0, z, 0.92 - 0.1 * k, 70 * k, 0); }),
  A("crouch quickly, 2 s, up", false, (t, z) => { const k = move(t, 2, 0.8) - move(t, 4.5, 0.8); return body(0, z, lerp(0.92, 0.35, k), 25 * k, -90); }),
  A("walk out to the side", false, (t, z) => body(Math.max(0, t - 2) * 1.1, z, 0.92, 0, 0)),
  A("walk up to the camera", false, (t, z) => body(0, Math.max(0.6, z - Math.max(0, t - 2) * 0.9), 0.92, 0, 0)),
];
/** 33 landmarks, or null once the shoulders have left the picture (what a pose model does, roughly) */
export function frame(a: Action, t: number, z: number, c: Cam, noise = 0.004, rnd = Math.random): P[] | null {
  const j = joints(a.at(t, z));
  const pts: P[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
  for (const k of [0, 11, 12, 23, 24]) { const p = project(j[k], c); const inside = p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1; pts[k] = { x: p.x + (rnd() - 0.5) * noise, y: p.y + (rnd() - 0.5) * noise, visibility: inside ? 0.95 : 0.1 }; }
  const seen = [0, 11, 12].filter((k) => pts[k].visibility! > 0.5).length;
  return seen === 0 ? null : pts;
}
export const cams: [string, Cam][] = [["laptop on desk, lid tilted up", { h: 1.0, tilt: 5, hfov: 70 }], ["laptop, lid level", { h: 1.0, tilt: 0, hfov: 70 }], ["shelf, pointing down", { h: 1.5, tilt: -15, hfov: 70 }]];
export const dists = [1.5, 2, 2.5, 3, 4];
/** repeatable noise, so a failing case can be run again */
export const seeded = (n: number) => () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648);
