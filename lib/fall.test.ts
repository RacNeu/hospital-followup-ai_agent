import { expect, test } from "vitest";
import { FallDetector, type FallState, type Point } from "./fall";
import { actions, cams, dists, frame, seeded } from "./fall-sim";

// Build a 33-point MediaPipe pose with only shoulders (11,12) and hips (23,24) set.
function pose(shoulder: Point, hip: Point): Point[] {
  const pts: Point[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5 }));
  pts[11] = pts[12] = shoulder;
  pts[23] = pts[24] = hip;
  return pts;
}
const standing = pose({ x: 0.5, y: 0.3 }, { x: 0.5, y: 0.55 });
const lying = pose({ x: 0.3, y: 0.85 }, { x: 0.6, y: 0.88 });
const sitting = pose({ x: 0.5, y: 0.5 }, { x: 0.5, y: 0.72 });

function run(d: FallDetector, frames: [number, Point[]][]) {
  return frames.map(([t, p]) => d.update(t, p));
}

test("fast drop then lying still past hold time → fall", () => {
  const d = new FallDetector({ holdMs: 3000 });
  const out = run(d, [[0, standing], [200, standing], [700, lying], [2000, lying], [3800, lying]]);
  expect(out.slice(0, 4)).not.toContain("fall");
  expect(out[4]).toBe("fall");
});

test("fall reported once, not every frame", () => {
  const d = new FallDetector({ holdMs: 1000 });
  const out = run(d, [[0, standing], [500, lying], [1600, lying], [1700, lying]]);
  expect(out.filter((x) => x === "fall")).toHaveLength(1);
});

test("slowly lying down (e.g. going to bed) is not a fall", () => {
  const d = new FallDetector({ holdMs: 1000 });
  const frames: [number, Point[]][] = [];
  for (let i = 0; i <= 10; i++) {
    const k = i / 10;
    frames.push([i * 600, pose({ x: 0.5 - 0.2 * k, y: 0.3 + 0.55 * k }, { x: 0.5 + 0.1 * k, y: 0.55 + 0.33 * k })]);
  }
  frames.push([8000, lying]);
  expect(run(d, frames)).not.toContain("fall");
});

test("sitting down quickly is not a fall (torso stays upright)", () => {
  const d = new FallDetector({ holdMs: 1000 });
  expect(run(d, [[0, standing], [400, sitting], [2000, sitting], [3000, sitting]])).not.toContain("fall");
});

test("getting up before hold time cancels", () => {
  const d = new FallDetector({ holdMs: 3000 });
  expect(run(d, [[0, standing], [400, lying], [1500, standing], [5000, standing]])).not.toContain("fall");
});

test("missing pose returns 'none'", () => {
  expect(new FallDetector().update(0, null)).toBe("none");
});

// Realistic movement seen by a webcam: every action, from three camera positions, at five distances.
function watch(action: (typeof actions)[number], cam: (typeof cams)[number][1], z: number, until = 9, fps = 30): FallState[] {
  const d = new FallDetector({ holdMs: 3000 });
  const rnd = seeded(7);
  return Array.from({ length: until * fps }, (_, i) => d.update((i * 1000) / fps, frame(action, i / fps, z, cam, 0.004, rnd)));
}
for (const action of actions) {
  test(`${action.fall ? "alerts" : "stays quiet"}: ${action.name}`, () => {
    const wrong = cams.flatMap(([name, cam]) => dists.filter((z) => watch(action, cam, z).includes("fall") !== action.fall).map((z) => `${name}, ${z} m`));
    expect(wrong).toEqual([]);
  });
}

test("works on a slow computer (8 pictures a second)", () => {
  const missed = actions.filter((a) => a.fall && !watch(a, cams[0][1], 2.5, 9, 8).includes("fall")).map((a) => a.name);
  expect(missed).toEqual([]);
});

test("keeps counting when the person disappears after the fall", () => {
  const d = new FallDetector({ holdMs: 3000 });
  run(d, [[0, standing], [300, standing], [600, pose({ x: 0.45, y: 0.6 }, { x: 0.55, y: 0.8 })], [800, lying]]);
  expect(d.update(1500, null)).toBe("down");
  expect(d.update(3900, null)).toBe("fall");
});

test("standing up again after an alert arms it for the next fall", () => {
  const d = new FallDetector({ holdMs: 1000 });
  const out = run(d, [[0, standing], [500, lying], [1600, lying], [4000, standing], [4500, standing], [5000, standing], [5500, lying], [6600, lying]]);
  expect(out.filter((x) => x === "fall")).toHaveLength(2);
});
