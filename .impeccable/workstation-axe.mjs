// axe on every /demo state, in both views and at phone width.
import { createRequire } from "node:module";
import { chromium } from "playwright";
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const base = process.argv[2];
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("console", (m) => m.type() === "error" && console.log("console error:", m.text().slice(0, 200)));
page.on("pageerror", (e) => console.log("page error:", e.message));
const idle = () => page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 120000 });
const check = async (name) => {
  await page.addScriptTag({ path: axe });
  const v = await page.evaluate(async () => (await window.axe.run()).violations.map((x) => `${x.impact} ${x.id}: ${x.nodes[0].html.slice(0, 120)}`));
  console.log(name, v.length ? v : "no violations");
};
await page.goto(base + "/"); await page.waitForTimeout(3000); await check("landing");
await page.goto(base + "/demo"); await page.waitForTimeout(800); await check("demo empty");
for (let d = 1; d <= 3; d++) {
  await page.getByRole("button", { name: d === 1 ? "Send day 1 check-ins" : `Skip to day ${d}` }).click();
  await page.waitForTimeout(1500); await idle();
}
await check("queue");
await page.getByRole("button", { name: "María García" }).first().click(); await page.waitForTimeout(400); await idle(); await check("patient record");
await page.getByRole("button", { name: "Play a patient" }).click(); await page.getByRole("button", { name: "Show English" }).click(); await page.waitForTimeout(500); await idle(); await check("demo phone open");
await page.keyboard.press("Escape"); console.log("escape closes the demo phone:", (await page.getByRole("heading", { name: /phone \(demo\)/ }).count()) === 0);
await page.getByRole("button", { name: /Monitoring/ }).click(); await page.waitForTimeout(300); await check("monitoring");
await page.getByRole("checkbox").check();
await page.getByRole("button", { name: /Simulate a fall/ }).click(); await page.waitForTimeout(300); await check("fall");
await page.getByRole("button", { name: "Open the alert" }).click(); await page.waitForTimeout(500);
console.log("fall card uses approved text:", await page.getByText("English, approved fixed text").count());
await page.setViewportSize({ width: 390, height: 844 }); await check("phone queue");
for (const v of [/Nurse queue/, "Patients", /Monitoring/]) { await page.getByRole("button", { name: v, exact: typeof v === "string" }).first().click(); await page.waitForTimeout(300); console.log("390", String(v), "overflow", await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)); await page.screenshot({ path: `.impeccable/review/n-390-${String(v).replace(/\W/g, "")}.png` }); }
await check("phone monitoring");
await page.getByRole("button", { name: "Play a patient" }).click(); await page.waitForTimeout(300); await check("phone demo panel"); await page.screenshot({ path: ".impeccable/review/n-390-play.png" }); await page.keyboard.press("Escape");
await page.emulateMedia({ reducedMotion: "reduce" });
for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
console.log("focused after 12 tabs:", await page.evaluate(() => document.activeElement?.textContent?.slice(0, 40)));
await browser.close();
