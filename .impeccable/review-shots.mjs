// Production captures for the finish review: first viewports after the board settles, plus the demo at day 3.
import { chromium } from "playwright";
const [base, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "msedge" });
async function landing(w, h, name) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  await page.goto(base + "/");
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${out}/${name}.png` });
  await page.screenshot({ path: `${out}/${name}-full.png`, fullPage: true });
  await page.close();
}
await landing(1440, 900, "desktop");
await landing(390, 844, "mobile");
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("console", (m) => m.type() === "error" && console.log("console error:", m.text()));
await page.goto(base + "/demo");
const idle = () => page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 120000 });
for (let d = 1; d <= 3; d++) {
  await page.getByRole("button", { name: d === 1 ? "Start day 1 check-ins" : `Advance to day ${d}` }).click();
  await page.waitForTimeout(1500);
  await idle();
}
await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/demo-desktop.png`, fullPage: true });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/demo-mobile.png`, fullPage: true });
await browser.close();
console.log("done");
