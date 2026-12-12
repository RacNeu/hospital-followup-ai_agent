// Captures the nurse app: queue, record, demo phone beside the queue, monitoring.
import { chromium } from "playwright";
const [base, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("pageerror", (e) => console.log("page error:", e.message));
const idle = () => page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 120000 });
const shot = (n) => page.screenshot({ path: `${out}/n-${n}.png` });
await page.goto(base + "/demo"); await page.waitForTimeout(800); await shot("0-empty");
for (let d = 1; d <= 3; d++) { await page.getByRole("button", { name: d === 1 ? "Send day 1 check-ins" : `Skip to day ${d}` }).click(); await page.waitForTimeout(1500); await idle(); }
await page.waitForTimeout(500); await shot("1-queue");
await page.getByRole("button", { name: "María García" }).first().click(); await page.waitForTimeout(500); await idle(); await shot("2-record");
await page.getByRole("button", { name: /Nurse queue/ }).click();
await page.getByRole("button", { name: "Play a patient" }).click(); await page.waitForTimeout(500); await idle(); await shot("3-play");
await page.keyboard.press("Escape");
await page.getByRole("button", { name: "Monitoring" }).click(); await page.waitForTimeout(400); await shot("4-monitor");
console.log("monitor bottom vs demo bar", await page.evaluate(() => [...document.querySelectorAll("section[aria-label='Demo tools']")].map((e) => e.getBoundingClientRect().top)[0] - document.querySelector("video").closest(".border-2").getBoundingClientRect().bottom));
await browser.close();
