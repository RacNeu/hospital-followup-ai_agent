// Drives /demo with a fake camera: translation, full-size monitoring, full screen, fall alert, phone layout.
import { chromium } from "playwright";
const [base, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "msedge", args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["camera"] });
// the browser's own fake camera sends no frames here, so feed the page a drawn room instead
await ctx.addInitScript(() => {
  navigator.mediaDevices.getUserMedia = async () => {
    const c = Object.assign(document.createElement("canvas"), { width: 1280, height: 720 });
    const x = c.getContext("2d");
    let n = 0;
    setInterval(() => {
      x.fillStyle = "#6b7f86"; x.fillRect(0, 0, 1280, 720);
      x.fillStyle = "#8a6f52"; x.fillRect(0, 520, 1280, 200);
      x.fillStyle = "#d9d2c3"; x.fillRect(120 + (n++ % 60), 300, 420, 240);
    }, 66);
    return (window.__cam = c.captureStream(15));
  };
});
const page = await ctx.newPage();
page.on("console", (m) => m.type() === "error" && console.log("console error:", m.text().slice(0, 300)));
page.on("pageerror", (e) => console.log("page error:", e.message));
const shot = (n, o = {}) => page.screenshot({ path: `${out}/ws-${n}.png`, ...o });
const idle = () => page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), null, { timeout: 120000 });
await page.goto(base + "/demo");
await page.waitForTimeout(800);
await shot("0-empty");
for (let d = 1; d <= 3; d++) {
  await page.getByRole("button", { name: d === 1 ? "Start day 1 check-ins" : `Advance to day ${d}` }).click();
  await page.waitForTimeout(1500);
  await idle();
}
await page.waitForTimeout(800);
await shot("1-queue", { fullPage: true });
await page.getByRole("button", { name: "Show English" }).click();
await page.waitForTimeout(500);
await idle();
await shot("2-phone-translated");
const box = page.getByRole("textbox", { name: /Reply in Spanish/ }).first();
await box.fill("Maria, please rest. I will call you at 10:30 today. Keep taking furosemide 40 mg.");
await page.getByRole("button", { name: "Translate my text to Spanish" }).click();
await page.waitForTimeout(3500);
console.log("converted:", await box.inputValue());
await page.getByRole("combobox").selectOption("ko");
await page.waitForTimeout(600);
await idle();
await shot("3-korean");
await page.getByRole("combobox").selectOption("en");
await page.getByRole("button", { name: /Monitoring/ }).click();
await page.waitForTimeout(400);
await shot("4-monitor-off");
await page.getByRole("checkbox").check();
await page.getByRole("button", { name: "Start the camera" }).click();
await page.getByText("Watching. No one in view.").first().waitFor({ timeout: 90000 });
await page.waitForTimeout(700);
await shot("5-monitor-on");
await page.getByRole("button", { name: "Full screen", exact: true }).click();
await page.waitForTimeout(700);
console.log("real full screen:", await page.evaluate(() => !!document.fullscreenElement));
await shot("6-full");
await page.keyboard.press("Escape");
await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
await page.waitForTimeout(500);
console.log("after exit:", await page.getByRole("button", { name: "Full screen", exact: true }).count());
await page.getByRole("button", { name: /Nurse queue/ }).click();
await page.waitForTimeout(500);
console.log("camera still on in queue view:", await page.evaluate(() => { const v = document.querySelector("video"); return v.srcObject?.getTracks()[0].readyState + " paused=" + v.paused; }));
await page.getByRole("button", { name: /Monitoring/ }).click();
await page.getByRole("button", { name: /Simulate a fall/ }).click();
await page.waitForTimeout(500);
await shot("7-fall");
await page.getByRole("button", { name: "Open the alert" }).click();
await page.waitForTimeout(600);
await idle();
await shot("8-alert");
await page.evaluate(() => { const t = window.__cam.getTracks()[0]; t.stop(); });
await page.waitForTimeout(600);
console.log("tab after camera dies:", await page.getByRole("button", { name: /Monitoring/ }).innerText());
await page.getByRole("button", { name: /Monitoring/ }).click();
await page.getByRole("button", { name: "Keep watching" }).click();
await page.waitForTimeout(300);
await shot("9-lost");
for (const [w, h] of [[390, 844], [768, 1024], [1920, 1080]]) {
  await page.setViewportSize({ width: w, height: h });
  for (const v of ["Nurse queue", "Monitoring"]) {
    await page.getByRole("button", { name: new RegExp(v) }).first().click();
    await page.waitForTimeout(400);
    console.log(w, v, "overflow", await page.evaluate(() => document.documentElement.scrollWidth - innerWidth));
    await shot(`${w}-${v.split(" ").pop()}`);
  }
}
await browser.close();
