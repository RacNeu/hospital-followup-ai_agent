// Plays the whole story through the side-by-side page. node .impeccable/review/story.mjs [base]
import { chromium } from "playwright";
const base = process.argv[2] ?? "http://localhost:3000";
const b = await chromium.launch({ channel: "msedge", args: ["--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1600, height: 1180 } });
p.setDefaultTimeout(15000);
p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 300))); p.on("console", (m) => m.type() === "error" && console.log("con", m.text().slice(0, 300)));
const shot = async (n) => { await p.waitForTimeout(1500); await p.screenshot({ path: `.impeccable/review/s-${n}.png` }); console.log(n, "overflow", await p.evaluate(() => document.documentElement.scrollWidth - innerWidth), "| step", await p.locator("li[aria-current] b").allTextContents()); };
await p.goto(base + "/demo", { waitUntil: "load", timeout: 90000 });
const me = p.frameLocator("iframe[title='Patient app']"), rn = p.frameLocator("iframe[title='Nurse app']");
await me.getByRole("button", { name: "English" }).click(); await rn.getByText("Priority queue").waitFor(); await shot("1");
await me.getByRole("button", { name: "Start check-in" }).click();
await me.getByLabel("What do you weigh").fill("70"); await me.getByRole("button", { name: "Continue" }).click();
await me.getByRole("checkbox", { name: "Short of breath lying" }).click(); await me.getByRole("checkbox", { name: "Ankles" }).click(); await me.getByRole("button", { name: "Continue" }).click();
await me.getByRole("radio", { name: "Yes, all" }).click(); await me.getByRole("button", { name: "Continue" }).click();
await me.getByRole("button", { name: "Send to my nurse" }).click(); await shot("2");
await rn.getByRole("button", { name: /Book a call.*María/ }).click(); await p.waitForTimeout(6000); await shot("3case");
await rn.getByRole("button", { name: "Book a time" }).click(); await rn.locator("[aria-label='Free times'] button").first().click(); await shot("4booked");
console.log(await me.getByRole("heading", { level: 1 }).textContent());
console.log("draft:", await rn.getByRole("dialog").locator("textarea").first().inputValue());
await rn.getByRole("button", { name: "Send reply" }).click(); await p.waitForTimeout(800);
await rn.getByRole("button", { name: "Record the call" }).click(); await p.waitForTimeout(600);
await rn.getByRole("dialog").getByRole("radio").first().check(); await shot("5record");

await rn.getByRole("dialog").getByRole("button", { name: /Save/ }).first().click(); await p.waitForTimeout(800);
if (await rn.getByRole("dialog").count()) await rn.getByRole("button", { name: "Close" }).click();
await me.getByRole("navigation").getByRole("button", { name: "Messages" }).click(); await shot("6called");
await p.getByRole("button", { name: "Skip to tomorrow" }).first().click(); await me.getByRole("navigation").getByRole("button", { name: "Home" }).click(); await shot("7tomorrow");
await me.getByRole("navigation").getByRole("button", { name: "Progress" }).click(); await rn.getByRole("link", { name: "María García" }).first().click().catch(() => console.log("no María row")); await shot("8progress");
// emergencies: told to Pip, and ticked in the check-in
await p.getByRole("button", { name: "Reset the sample" }).first().click(); await p.waitForTimeout(2500);
await me.getByRole("button", { name: "English" }).click(); await me.getByRole("navigation").getByRole("button", { name: "Pip" }).click();
const t0 = Date.now(); await me.getByLabel("Write to Pip").fill("my chest hurts a lot"); await me.getByRole("button", { name: "Send" }).click(); await me.getByRole("heading", { name: "You may need help now" }).waitFor(); console.log("urgent after", Date.now() - t0, "ms"); await shot("9urgent");
await b.close();
