import { chromium } from "playwright";
const [base, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "msedge" });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("console", (m) => m.type() === "error" && console.log("console error:", m.text()));
await page.goto(base + "/demo");
const idle = () => page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 120000 });
for (let d = 1; d <= 3; d++) {
  await page.getByRole("button", { name: d === 1 ? "Start day 1 check-ins" : `Advance to day ${d}` }).click();
  await page.waitForTimeout(1500);
  await idle();
  console.log("day", d, "done");
}
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/demo-desktop.png`, fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/demo-mobile.png`, fullPage: true });
console.log("overflow", await page.evaluate(() => document.documentElement.scrollWidth));
await browser.close();
