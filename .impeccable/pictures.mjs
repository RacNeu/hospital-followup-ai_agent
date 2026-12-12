// README pictures and the share image, taken from the running app. node .impeccable/pictures.mjs <base>
import { chromium } from "playwright";
const base = process.argv[2];
const b = await chromium.launch({ channel: "msedge" });
const ctx = await b.newContext({ viewport: { width: 1600, height: 1130 } }), p = await ctx.newPage();
await p.goto(base + "/demo");
const me = p.frameLocator("iframe[title='Patient app']"), rn = p.frameLocator("iframe[title='Nurse app']");
const checkIn = async (x, shot) => {
  await x.getByRole("button", { name: "Start check-in" }).click(); await x.getByLabel("What do you weigh").fill("70"); await x.getByRole("button", { name: "Continue" }).click();
  await x.getByRole("checkbox", { name: "Short of breath lying" }).click(); await x.getByRole("checkbox", { name: "Ankles" }).click(); await shot?.(); await x.getByRole("button", { name: "Continue" }).click();
  await x.getByRole("radio", { name: "Yes, all" }).click(); await x.getByRole("button", { name: "Continue" }).click(); await x.getByRole("button", { name: "Send to my nurse" }).click();
};
await me.getByRole("button", { name: "English" }).click(); await rn.getByText("Priority queue").waitFor(); await checkIn(me); await p.waitForTimeout(3000);
await p.screenshot({ path: "docs/images/both-apps.png" });
const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }), m = await c2.newPage(), pics = [];
const shot = async () => { await m.waitForTimeout(900); pics.push((await m.screenshot()).toString("base64")); };
await m.goto(base + "/patient"); await m.getByRole("button", { name: "English" }).click(); await shot(); await checkIn(m, shot);
await m.getByRole("navigation").getByRole("button", { name: "Progress" }).click(); await shot();
await m.getByRole("navigation").getByRole("button", { name: "Pip" }).click(); await m.getByRole("button", { name: "Tell me something nice" }).click(); await m.waitForFunction(() => document.querySelectorAll("ol li").length >= 3, null, { timeout: 40000 }); await shot();
const w = await b.newPage({ viewport: { width: 1600, height: 880 } });
await w.setContent(`<body style="margin:0;background:#F4F7F8;display:flex;justify-content:center;gap:22px;align-items:center;height:880px">${pics.map((d) => `<div style="background:#17384A;padding:8px;border-radius:40px"><img style="display:block;width:355px;border-radius:32px" src="data:image/png;base64,${d}"></div>`).join("")}</body>`);
await w.waitForTimeout(400); await w.screenshot({ path: "docs/images/patient-app.png" });
const o = await b.newPage({ viewport: { width: 1200, height: 630 } }); await o.goto(base); await o.waitForTimeout(2500); await o.screenshot({ path: "public/og.png" });
await b.close();
