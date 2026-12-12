// The daily check-in message to many patients, the month calendar and the language setting. node .impeccable/hello.mjs [base]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
const base = process.argv[2] ?? "http://localhost:3000";
mkdirSync(".impeccable/review", { recursive: true });
const b = await chromium.launch({ channel: "msedge" });
const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 } });
await ctx.clock.install({ time: new Date(2026, 11, 14, 10, 0) }); // at night the sample check-ins count as yesterday
const n = await ctx.newPage(), m = await ctx.newPage();
await m.setViewportSize({ width: 390, height: 844 });
for (const p of [n, m]) { p.setDefaultTimeout(20000); p.on("pageerror", (e) => console.log("ERR", e.message.slice(0, 300))); p.on("console", (c) => c.type() === "error" && console.log("con", c.text().slice(0, 300))); }
const is = (what, ok, got = "") => console.log(ok ? "PASS" : "FAIL", what, ok ? "" : got);
const shot = async (p, name) => { await p.waitForTimeout(500); await p.screenshot({ path: `.impeccable/review/h-${name}.png` }); };
await n.goto(base + "/nurse"); await n.getByText("Priority queue").waitFor(); await shot(n, "dash");
const d = n.locator("dialog[open]");
await n.getByRole("button", { name: "Send daily check-in" }).click(); await d.getByText("What they will read").waitFor(); await shot(n, "form");
is("starts with the patients who have not checked in", (await d.locator("input:checked").count()) === 2, await d.locator("input:checked").count());
is("the urgent patient cannot be chosen", (await d.getByRole("checkbox", { name: /Teresa/ }).count()) === 0 && (await d.getByText("Urgent. Needs a call, not a message.").isVisible()));
await d.getByRole("button", { name: "Everyone" }).click(); is("everyone else", (await d.locator("input:checked").count()) === 7, await d.locator("input:checked").count());
await d.getByRole("checkbox", { name: /John/ }).uncheck();
is("ready text needs no translating", await d.getByRole("button", { name: "Send to 6 patients" }).isVisible());
await d.getByLabel("Your message").fill("Good morning, Ana here. Did you sleep well? Please weigh yourself before 9:00.");
await d.getByRole("button", { name: "Translate to" }).click(); await d.getByRole("button", { name: "Send to 6 patients" }).waitFor({ timeout: 40000 });
console.log("    ", (await d.locator("dd").allTextContents()).join(" | ")); await d.evaluate((e) => (e.scrollTop = 9999)); await shot(n, "translated");
await d.getByRole("button", { name: "Send to 6 patients" }).click(); await d.getByText("Sent to 6 patients").waitFor(); await shot(n, "sent");
await d.getByRole("button", { name: "Close" }).click(); is("queue says it was sent", await n.getByText(/Message sent at .* no answer yet/).first().isVisible()); await shot(n, "after");
// María reads it and writes back
await m.goto(base + "/patient"); await m.getByRole("button", { name: "Español" }).click(); await m.getByRole("heading", { level: 1 }).waitFor(); await m.waitForTimeout(2500);
is("the patient sees it on her home page", await m.getByText("Ana, su enfermera").first().isVisible()); await m.screenshot({ path: ".impeccable/review/h-home.png", fullPage: true });
await m.getByRole("button", { name: "Escriba a su enfermera" }).click(); await shot(m, "messages");
await m.getByLabel("Escriba a su enfermera").fill("Dormí bien, gracias. Peso 68,6 kilos y me siento bien."); await m.getByRole("button", { name: "Enviar" }).click();
await n.waitForTimeout(9000); await n.getByRole("button", { name: /María/ }).last().click(); await shot(n, "answer");
is("her answer counts as today's check-in", await d.getByText("Check-in by message").isVisible());
// the nurse writes her own reply in English
const box = d.locator("textarea").first(); await n.waitForFunction(() => document.querySelector("dialog textarea").getAttribute("aria-busy") === "false"); is("the nurse reads the draft in English", (await box.getAttribute("lang")) === "en"); console.log("    ", await box.inputValue()); await shot(n, "draft"); await box.fill("Great news, María. See you at the clinic."); await d.getByRole("button", { name: "Translate to Spanish" }).click(); await d.getByRole("button", { name: "Send reply" }).waitFor(); const es = await d.locator("form p[lang=es]").textContent(); console.log("    ", es); await shot(n, "reply");
await d.getByRole("button", { name: "Send reply" }).click(); await m.waitForTimeout(800); is("she gets the Spanish, not the English", await m.getByText(es).first().isVisible());
await d.getByRole("button", { name: "Close" }).click();
await n.goto(base + "/nurse/follow-ups"); await n.getByRole("button", { name: "Month" }).waitFor(); await shot(n, "week");
await n.getByRole("button", { name: "Month" }).click(); await shot(n, "month");
is("a whole month", (await n.getByRole("group", { name: "Month calendar" }).locator("li").count()) >= 28);
await n.getByRole("button", { name: "Later" }).first().click(); await shot(n, "next-month"); console.log("    ", await n.getByRole("heading", { level: 2 }).first().textContent());
await n.getByRole("button", { name: "Today" }).click(); await n.setViewportSize({ width: 390, height: 844 }); await shot(n, "month-phone");
is("no sideways scroll on a phone", (await n.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 0);
// ways back
await m.goto(base + "/patient"); await m.getByRole("link", { name: "Nurse dashboard" }).click(); await m.waitForURL("**/nurse"); await m.getByRole("link", { name: "Back to the start page" }).last().click(); await m.waitForURL(base + "/"); is("patient app to dashboard to start page", true);
await b.close();
