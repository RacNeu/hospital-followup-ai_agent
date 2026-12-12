// Records Pip's fixed lines as small mp3 files, skipping the ones already there.
// Usage: node --env-file=.env.local .impeccable/pip-voice.mjs <folder with @breezystack/lamejs> [voice] [out folder] [only: en/hello,...]
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { LINES } from "../lib/pip/lines.ts";
import { RATE, speak } from "../lib/pip/speak.ts";
const [lameDir, voice = "Leda", dir = "public/pip", only] = process.argv.slice(2);
const { Mp3Encoder } = await import(pathToFileURL(`${lameDir}/node_modules/@breezystack/lamejs/dist/lamejs.js`).href);
for (const [lang, lines] of Object.entries(LINES)) for (const [key, text] of Object.entries(lines)) {
  const out = `${dir}/${lang}/${key}.mp3`;
  if (existsSync(out) || (only && !only.split(",").includes(`${lang}/${key}`))) continue;
  try {
    const raw = Buffer.concat(await Array.fromAsync(await speak(text, process.env.GOOGLE_GENERATIVE_AI_API_KEY, voice)));
    const pcm = new Int16Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + (raw.length & ~1)));
    const loud = (i) => Math.abs(pcm[i]) > 260; let a = 0, b = pcm.length - 1; while (a < b && !loud(a)) a++; while (b > a && !loud(b)) b--;
    const cut = pcm.subarray(Math.max(0, a - 1200), Math.min(pcm.length, b + 4800)), enc = new Mp3Encoder(1, RATE, 56), parts = [];
    for (let i = 0; i < cut.length; i += 1152) parts.push(Buffer.from(enc.encodeBuffer(cut.subarray(i, i + 1152))));
    parts.push(Buffer.from(enc.flush()));
    mkdirSync(`${dir}/${lang}`, { recursive: true }); writeFileSync(out, Buffer.concat(parts));
    console.log(lang, key, (cut.length / RATE).toFixed(1) + "s", Math.round(Buffer.concat(parts).length / 1024) + "KB");
  } catch (e) { console.log(lang, key, "FAILED", e.message); }
  await new Promise((f) => setTimeout(f, 1500));
}
