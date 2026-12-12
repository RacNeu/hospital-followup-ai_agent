// Every page at three widths: sideways scroll, page errors, one h1, accessibility. node .impeccable/review/checks.mjs [base]
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:3100";
const axe = readFileSync("node_modules/axe-core/axe.min.js", "utf8");
const b = await chromium.launch({ channel: "msedge" });
let bad = 0;
async function check(p, name) {
  await p.waitForTimeout(900);
  await p.evaluate(axe);
  const r = await p.evaluate(async () => ({ over: document.documentElement.scrollWidth - innerWidth, h1: [...document.querySelectorAll("h1")].filter((h) => h.offsetParent !== null || h.className.includes("sr-only")).length, axe: (await window.axe.run(document, { resultTypes: ["violations"], iframes: false })).violations.map((v) => `${v.impact} ${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(" ") + " " + (n.any[0]?.message ?? "")).join(" | ")}`) }));
  const ok = r.over <= 0 && r.h1 === 1 && !r.axe.length;
  if (!ok) bad++;
  console.log(ok ? "ok  " : "BAD ", name, ok ? "" : JSON.stringify(r, null, 1));
}
for (const [w, h] of [[390, 844], [768, 1024], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: w === 768 ? "reduce" : "no-preference" });
  const p = await ctx.newPage();
  p.on("pageerror", (e) => (bad++, console.log("PAGE ERROR", p.url(), e.message.slice(0, 200))));
  p.on("response", (r) => r.status() >= 400 && console.log(r.status(), r.url()));
  for (const path of ["/", "/nurse", "/nurse/patients", "/nurse/patients/maria", "/nurse/monitoring", "/nurse/follow-ups", "/nurse/reports", "/demo", "/nothing-here"]) {
    await p.goto(base + path, { waitUntil: "load" });
    await check(p, `${w} ${path}`);
    await p.screenshot({ path: `.impeccable/review/c-${w}${path.replace(/\//g, "_")}.png`, fullPage: true });
  }
  await p.goto(base + "/nurse"); await p.getByRole("button", { name: /Book a call.*Teresa/ }).click(); await check(p, `${w} case`); await p.screenshot({ path: `.impeccable/review/c-${w}_case.png` });
  await p.goto(base + "/nurse"); await p.getByRole("button", { name: "Send daily check-in" }).click(); await p.getByRole("button", { name: "Everyone" }).click(); await check(p, `${w} daily message`); await p.screenshot({ path: `.impeccable/review/c-${w}_hello.png` });
  await p.goto(base + "/nurse/follow-ups"); await p.getByRole("button", { name: "Month" }).click(); await check(p, `${w} month`);
  await p.goto(base + "/patient"); await check(p, `${w} patient welcome`);
  await p.getByRole("button", { name: "Tagalog" }).click(); await check(p, `${w} patient home tl`); await p.screenshot({ path: `.impeccable/review/c-${w}_home-tl.png` });
  for (const t of [1, 2, 3, 4]) { await p.getByRole("navigation").getByRole("button").nth(t).click(); await check(p, `${w} patient tab ${t}`); await p.screenshot({ path: `.impeccable/review/c-${w}_tab${t}.png` }); }
  await p.getByRole("navigation").getByRole("button").first().click(); await p.getByRole("button", { name: "Simulan" }).click(); await p.locator("input").fill("61,5"); await check(p, `${w} weight`);
  await p.getByRole("button", { name: "Magpatuloy" }).click(); await p.waitForTimeout(300);
  console.log("   asked again about a big change:", await p.getByRole("alert").first().textContent());
  await p.getByRole("button", { name: "Opo" }).click(); await check(p, `${w} feel`);
  await p.getByRole("checkbox").first().click(); await p.getByRole("button", { name: "Magpatuloy" }).click(); await check(p, `${w} urgent`); await p.screenshot({ path: `.impeccable/review/c-${w}_urgent-tl.png` });
  await ctx.close();
}
console.log("problems:", bad);
await b.close();
