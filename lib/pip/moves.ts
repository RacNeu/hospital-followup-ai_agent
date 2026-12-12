// Pip's movements, shared by every way of drawing Pip. A pose is a set of numbers; each move says how they change over time (seconds).
export const REST = { y: 0, squash: 0, lean: 0, turn: 0, look: 0, tilt: 0, aL: 16, aR: -16, lx: 0, ly: 0, rx: 0, ry: 0, eye: 1, happy: 0, px: 0, py: 0, mw: 17, mo: 13, smile: 7, sit: 0, leaf: 0, blush: 0.75, hug: 0 };
const S = Math.sin;
const PI2 = Math.PI * 2;

export type Pose = { [K in keyof typeof REST]: number };

// each move: time in seconds -> the numbers that differ from REST
export const MOVES = {
  idle(t: number) {
    const b = S(t * 2.1), w = t % 9, wave = w > 6 && w < 8.2; // a small wave now and then
    return { y: -2 - b * 2, squash: b * 0.012, leaf: S(t * 2.1 - 0.7) * 5, aL: wave ? 138 + S(t * 11) * 15 : 16 + b * 3, aR: -16 - b * 3, mo: wave ? 19 : 9, tilt: wave ? -3 : S(t * 0.8) * 1.4, px: S(t * 0.55) * 2 };
  },
  wave: (t: number) => ({ y: -3 - S(t * 4) * 3, aL: 142 + S(t * 10) * 18, aR: -20, tilt: -4, mo: 21, mw: 19, leaf: S(t * 5) * 7, squash: S(t * 4) * 0.014 }),
  walk(t: number) {
    const p = t * PI2 * 1.45;
    return { turn: 1, y: -5 - Math.abs(S(p)) * 8, lean: 3 + S(p) * 2.6, lx: S(p) * 27, ly: Math.max(0, Math.cos(p)) * 17, rx: -S(p) * 27, ry: Math.max(0, -Math.cos(p)) * 17, aL: 14 - S(p) * 34, aR: -14 - S(p) * 34, leaf: -8 + S(p * 2) * 7, mo: 12, squash: Math.cos(p * 2) * 0.016 };
  },
  run(t: number) {
    const p = t * PI2 * 2.7;
    return { turn: 1.15, y: -12 - Math.abs(S(p)) * 19, lean: 13 + S(p) * 2, lx: S(p) * 43, ly: Math.max(0, Math.cos(p)) * 31, rx: -S(p) * 43, ry: Math.max(0, -Math.cos(p)) * 31, aL: 36 - S(p) * 60, aR: -8 - S(p) * 60, leaf: -24 + S(p * 2) * 9, mo: 23, mw: 20, squash: Math.cos(p * 2) * 0.03 };
  },
  listen: (t: number) => ({ tilt: 9 + S(t * 1.6) * 1.6, look: 0.25, aL: 18, aR: -147 + S(t * 1.6) * 3, mo: 2, mw: 12, smile: 6, px: 3, py: -1, leaf: 9 + S(t * 3.2) * 4, y: -S(t * 1.6) * 2 }),
  think: (t: number) => ({ tilt: -5, look: 0.35, px: 4, py: -7, mw: 7, mo: 7 + S(t * 1.3), smile: 1, aL: 14, aR: -16, hug: 0.5, leaf: S(t * 1.4) * 6, y: -S(t * 1.4) * 2 }),
  comfort: (t: number) => ({ sit: 1, happy: 1, hug: 1, smile: 8, mo: 0, mw: 13, tilt: S(t * 0.9) * 2.4, squash: S(t * 1.5) * 0.013, leaf: S(t * 1.5 - 0.6) * 5, blush: 1 }),
  celebrate(t: number) {
    const c = (t * 1.35) % 1, air = S(Math.min(1, Math.max(0, (c - 0.16) / 0.66)) * Math.PI), land = c < 0.16 ? S((c / 0.16) * Math.PI) : 0;
    return { y: -air * 52, squash: air * 0.04 - land * 0.085, aL: 146 + S(t * 13) * 13, aR: -146 + S(t * 13) * 13, lx: -air * 9, rx: air * 9, mo: 27, mw: 22, happy: air > 0.25 ? 1 : 0, leaf: -air * 13 + land * 15, tilt: S(t * 4.2) * 5, blush: 1 };
  },
  // speaking: the mouth opens and closes unevenly, the way words do
  talk: (t: number) => ({ y: -2 - S(t * 2.6) * 2, mo: 5 + Math.abs(S(t * 8.3) * S(t * 3.1 + 1)) * 17, mw: 16 + S(t * 5.7) * 2, tilt: S(t * 1.3) * 3, aL: 22 + S(t * 2.2) * 9, aR: -22 + S(t * 2.6 + 1) * 11, leaf: S(t * 2.6) * 5, squash: S(t * 2.6) * 0.01 }),
} satisfies Record<string, (t: number) => Partial<Pose>>;

export type Move = keyof typeof MOVES;
