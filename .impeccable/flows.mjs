// Telegram (against a stand-in server on :4999), voice input, records import and adding a patient, in the real app.
// node .impeccable/flows.mjs <base> <wav file>
import { chromium } from "playwright";
const [base, wav] = process.argv.slice(2);
const T = "http://127.0.0.1:4999";
const say = (id, x) => fetch(T + "/__add", { method: "POST", body: JSON.stringify({ chat: { id, type: "private" }, from: { first_name: "Sam" }, ...(typeof x === "string" ? { text: x } : x) }) });
const all = async () => (await fetch(T + "/__sent")).json();
const ok = (n, v, extra = "") => console.log(v ? "PASS" : "FAIL", n, extra);
const b = await chromium.launch({ channel: "msedge", args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", `--use-file-for-fake-audio-capture=${wav}`] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["microphone"] });
const p = await ctx.newPage(); p.setDefaultTimeout(30000);
p.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
const body = () => p.evaluate(() => document.body.innerText);
const sentWith = async (re, ms = 15000) => { for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 300))) { const m = (await all()).find((x) => re.test(x.text)); if (m) return m; } return null; };

await p.goto(base + "/nurse/patients/john"); await p.getByRole("tab", { name: "Messages" }).click();
await p.getByRole("button", { name: "Answer as John on Telegram" }).click();
const href = await p.getByRole("link", { name: "open Telegram here" }).getAttribute("href");
await say(666, "/start wrongcode"); await say(555, "/start " + href.split("start=")[1]);
await p.getByText("is answering as John Davis on Telegram").waitFor(); ok("phone linked", true);
await say(666, "INTRUDER 200 kg"); await say(555, "92.1 kg, feeling ok, took my pills, can I take ibuprofen?");
await p.getByText("can I take ibuprofen").first().waitFor(); ok("message shows in the record", true);
ok("patient hears back at once", !!(await sentWith(/^Thank you, we have your message/)));
ok("other chats never reach the app", !(await body()).includes("INTRUDER"));
await p.goto(base + "/nurse"); await p.getByRole("button", { name: /John Davis/ }).first().click();
const draft = p.getByRole("dialog").locator("textarea").first(); await p.waitForFunction(() => document.querySelector("dialog textarea")?.value.length > 20, null, { timeout: 40000 }).catch(async () => { await p.screenshot({ path: ".impeccable/review/f-stuck.png" }); console.log(await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem("homeward-care-v1")).items.filter((i) => i.checkIn.patientId === "john").slice(-2), null, 1))); process.exit(1); });
const words = await draft.inputValue(); ok("draft waits for the nurse", !(await all()).some((m) => m.text === words), words.slice(0, 160));
await p.screenshot({ path: ".impeccable/review/f-ibuprofen.png" });
await p.getByRole("button", { name: "Send reply" }).click(); ok("approved reply reaches the phone", !!(await sentWith(new RegExp(words.slice(0, 30).replace(/[^\w ]/g, ".")))));
if (await p.getByRole("dialog").count()) await p.getByRole("button", { name: "Close" }).click();
await say(555, { voice: { file_id: "v", mime_type: "audio/wav", file_size: 200000 } });
await p.waitForFunction(() => /\d/.test(JSON.parse(localStorage.getItem("homeward-care-v1")).chats.john.filter((m) => m.voice).at(-1)?.text ?? ""), null, { timeout: 60000 }); ok("voice message became text", true);
await say(555, "I have strong chest pain right now"); ok("emergency text goes out at once", !!(await sentWith(/911/)));
const post = (path, x) => fetch(base + "/api/telegram/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(x) }).then((r) => r.status);
ok("forged link refused", (await post("send", { link: "555." + "0".repeat(64), text: "hi" })) === 403);
await p.goto(base + "/nurse/patients/john"); await p.getByRole("tab", { name: "Messages" }).click(); await p.getByRole("button", { name: "Disconnect" }).click(); ok("disconnect works", await p.getByRole("button", { name: /on Telegram$/ }).isVisible());

await p.goto(base + "/nurse/patients"); await p.getByRole("button", { name: "Import from hospital records" }).click(); await p.getByRole("button", { name: "Records imported" }).waitFor({ timeout: 60000 }); ok("records imported", true, (await p.locator("h1 + p").last().textContent()));
await p.screenshot({ path: ".impeccable/review/f-import.png", fullPage: true });

const m = await ctx.newPage(); await m.setViewportSize({ width: 390, height: 844 }); m.setDefaultTimeout(30000); m.on("pageerror", (e) => console.log("PAGE ERROR", e.message));
await m.goto(base + "/patient"); await m.getByRole("button", { name: "English" }).click(); await m.getByRole("navigation").getByRole("button", { name: "Pip" }).click();
await m.getByRole("button", { name: "Speak" }).click(); await m.waitForTimeout(5000); await m.screenshot({ path: ".impeccable/review/f-listen.png" });
const spoke = m.waitForResponse((r) => r.url().includes("/api/speak"), { timeout: 60000 }).then((r) => r.status()).catch(() => "none");
await m.getByRole("button", { name: "Stop and write it down" }).click(); ok("Pip answered a spoken message aloud", (await spoke) === 200, await spoke);
await m.waitForTimeout(1200); await m.screenshot({ path: ".impeccable/review/f-answer.png" }); console.log((await m.locator("ol li").allTextContents()).slice(1));
await b.close();
