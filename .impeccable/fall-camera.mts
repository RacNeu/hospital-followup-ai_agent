/* eslint-disable @typescript-eslint/no-explicit-any */
// Plays a drawn person falling (or sitting down) into the real app through a fake webcam, with the real pose model.
// Usage: node .impeccable/fall-camera.mts <base> <out folder>
import { chromium } from "playwright";
import { writeFileSync } from "fs";
import { resolve } from "path";
import { actions, joints, project, type Body } from "../lib/fall-sim.ts";
const [base, out] = process.argv.slice(2);
const cam = { h: 1.0, tilt: 3, hfov: 70 }, FPS = 15, LEAD = 4; // seconds standing still first, so tracking settles
type V = [number, number, number];
const plus = (a: V, b: V, k: number): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

function parts(b: Body, z: number) {
  const j = joints(b), sh = plus(b.hip, b.up, 0.5);
  const leg = (s: number) => { const hip = plus(b.hip, b.right, 0.1 * s), foot: V = [0.13 * s, 0.06, z]; const gap = 0.88 - Math.hypot(hip[0] - foot[0], hip[1] - foot[1], hip[2] - foot[2]); const knee = plus(plus(hip, [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]], 0.5), [0.5 * s, 0.35, -0.4], Math.max(0, gap)); return [hip, knee, foot]; };
  const arm = (s: number) => { const a = plus(sh, b.right, 0.2 * s), e = plus(plus(a, b.up, -0.28), b.right, 0.07 * s); return [a, e, plus(plus(e, b.up, -0.25), b.right, 0.02 * s)]; };
  const P = (v: V) => { const p = project(v, cam), q = project(plus(v, [0.1, 0, 0], 1), cam); return { x: p.x, y: p.y, m: Math.abs(q.x - p.x) * 10 }; }; // m: one metre at that depth
  return { head: P(plus(sh, b.up, 0.27)), neck: P(sh), hip: P(b.hip), sides: [P(j[11]), P(j[12]), P(j[24]), P(j[23])], legs: [leg(1).map(P), leg(-1).map(P)], arms: [arm(1).map(P), arm(-1).map(P)], up: P(plus(sh, b.up, 0.5)) };
}

const maker = await chromium.launch({ channel: "msedge" });
const page = await maker.newPage({ viewport: { width: 960, height: 540 } });
await page.setContent('<canvas id="c" width="960" height="540"></canvas>');
async function film(name: string, z: number) {
  const a = actions.find((x) => x.name === name)!;
  const frames = Array.from({ length: (LEAD + 9) * FPS }, (_, i) => parts(a.at(Math.max(0, i / FPS - LEAD), z), z));
  const jpgs: string[] = await page.evaluate((fs) => fs.map((f: any) => {
    const c = document.getElementById("c") as HTMLCanvasElement, g = c.getContext("2d")!, W = 960, H = 540;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#d9d3c6"); bg.addColorStop(0.55, "#cfc8b9"); bg.addColorStop(0.56, "#8c6f50"); bg.addColorStop(1, "#6f573e"); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = "#b7c7d6"; g.fillRect(70, 60, 150, 170); g.lineCap = g.lineJoin = "round";
    const limb = (p: any[], w: number, dark: string, light: string) => { for (const [k, col] of [[1, dark], [0.7, light]] as const) { g.strokeStyle = col; g.lineWidth = w * p[0].m * W * k; g.beginPath(); p.forEach((q, i) => (i ? g.lineTo(q.x * W, q.y * H) : g.moveTo(q.x * W, q.y * H))); g.stroke(); } };
    f.legs.forEach((l: any) => { limb(l, 0.15, "#1d2c47", "#2c416a"); const t = l[2]; g.fillStyle = "#222"; g.beginPath(); g.ellipse(t.x * W, t.y * H + 4, 0.08 * t.m * W, 0.05 * t.m * W, 0, 0, 7); g.fill(); });
    const s = f.sides; g.fillStyle = "#a8382f"; g.strokeStyle = "#8f2d26"; g.lineWidth = 0.12 * f.neck.m * W; g.beginPath(); s.forEach((q: any, i: number) => (i ? g.lineTo(q.x * W, q.y * H) : g.moveTo(q.x * W, q.y * H))); g.closePath(); g.stroke(); g.fill();
    f.arms.forEach((l: any) => { limb(l, 0.1, "#8f2d26", "#b8473d"); const h = l[2]; g.fillStyle = "#d9a37c"; g.beginPath(); g.arc(h.x * W, h.y * H, 0.055 * h.m * W, 0, 7); g.fill(); });
    const h = f.head, r = 0.115 * h.m * W, ang = Math.atan2((f.up.y - f.neck.y) * H, (f.up.x - f.neck.x) * W) + Math.PI / 2;
    limb([f.neck, h], 0.11, "#c08b66", "#d9a37c"); g.save(); g.translate(h.x * W, h.y * H); g.rotate(ang);
    g.fillStyle = "#3a2a20"; g.beginPath(); g.ellipse(0, -r * 0.2, r * 0.95, r * 1.15, 0, 0, 7); g.fill(); g.fillStyle = "#dcaa84"; g.beginPath(); g.ellipse(0, r * 0.12, r * 0.78, r * 1.02, 0, 0, 7); g.fill();
    for (const x of [-1, 1]) { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(x * r * 0.3, 0, r * 0.16, r * 0.1, 0, 0, 7); g.fill(); g.fillStyle = "#2a1c14"; g.beginPath(); g.arc(x * r * 0.3, 0, r * 0.08, 0, 7); g.fill(); g.fillRect(x * r * 0.3 - r * 0.17, -r * 0.24, r * 0.34, r * 0.06); }
    g.strokeStyle = "#b07a58"; g.lineWidth = r * 0.08; g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * 0.08, r * 0.32); g.lineTo(r * 0.06, r * 0.34); g.stroke(); g.strokeStyle = "#9c4a42"; g.beginPath(); g.arc(0, r * 0.45, r * 0.26, 0.3, 2.8); g.stroke(); g.restore();
    return c.toDataURL("image/jpeg", 0.85).split(",")[1];
  }), frames as any);
  const file = resolve(out, "cam.mjpeg"); writeFileSync(file, Buffer.concat(jpgs.map((j) => Buffer.from(j, "base64")))); return { file, fall: a.fall };
}
const all: [string, number][] = [["fall sideways", 3], ["fall toward camera", 3], ["fall away from camera", 3], ["collapse to sitting on floor", 3], ["fall sideways", 1.8], ["sit down on chair fast", 3], ["bend sideways, 5 s", 3]];
const only = process.argv[4]; // part of a name, to run one case
const cases = all.filter(([n]) => !only || n.includes(only));
let bad = 0;
for (const [name, z] of cases) {
  const { file, fall } = await film(name, z);
  const b = await chromium.launch({ channel: "msedge", args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-video-capture=${file}`, "--enable-unsafe-swiftshader"] });
  const p = await b.newPage({ viewport: { width: 1280, height: 860 } });
  await p.goto(base + "/demo"); await p.getByRole("button", { name: "Monitoring" }).click(); await p.locator('input[type="checkbox"]').check(); await p.getByRole("button", { name: "Start the camera" }).click();
  await p.getByText("Watching.", { exact: false }).first().waitFor({ timeout: 60000 }).catch(() => {});
  const alerted = await p.getByText("Possible fall. Call").first().waitFor({ timeout: 24000 }).then(() => true, () => false); // long enough for the clip to play through once or more
  await p.screenshot({ path: resolve(out, `fall-${name.replace(/\W+/g, "-")}-${z}.png`) });
  const log = (await p.locator("aside ol li").allInnerTexts()).reverse().map((l) => l.replace(/\s+/g, " ").slice(6, 46));
  const problem = await p.locator("[role=alert]").allInnerTexts(); if (problem.join("").trim()) console.log("   app says:", problem.join(" "));
  if (alerted !== fall) bad++;
  console.log(alerted === fall ? "PASS" : "FAIL", `${name}, ${z} m:`, alerted ? "alert" : "no alert", "|", log.join(" > "));
  await b.close();
}
await maker.close(); process.exitCode = bad ? 1 : 0;
