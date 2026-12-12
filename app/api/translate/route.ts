import { isLang } from "@/lib/translate";
import { translate } from "@/lib/translate-agent";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { texts?: unknown; to?: unknown } | null;
  const texts = body?.texts;
  if (!isLang(body?.to) || !Array.isArray(texts) || texts.length < 1 || texts.length > 40 || !texts.every((t) => typeof t === "string" && t.length <= 4000)) {
    return Response.json({ error: "texts (1 to 40 strings) and a supported language are required" }, { status: 400 });
  }
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return Response.json({ error: "Server is missing GOOGLE_GENERATIVE_AI_API_KEY" }, { status: 500 });
  }
  try {
    return Response.json({ translations: await translate(texts, body.to) });
  } catch (e) {
    console.error("translate failed", e);
    return Response.json({ error: e instanceof Error ? e.message : "Translation failed" }, { status: 500 });
  }
}
