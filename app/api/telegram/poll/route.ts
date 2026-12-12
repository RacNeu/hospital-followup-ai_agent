import { botUsername, findStart, latestUpdates, makeLink, messagesAfter, readLink } from "@/lib/telegram";

/** {code}: has someone pressed Start with this code yet? {link, after}: anything new in the linked chat? */
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_BOT_TOKEN;
  if (!secret) {
    return Response.json({ error: "Telegram is not set up here. Add TELEGRAM_BOT_TOKEN to this site's environment variables and redeploy." }, { status: 503 });
  }
  const body = (await req.json().catch(() => null)) as { code?: unknown; link?: unknown; after?: unknown } | null;
  try {
    if (typeof body?.code === "string" && /^[0-9a-f]{32}$/.test(body.code)) {
      const [bot, updates] = await Promise.all([botUsername(), latestUpdates()]);
      const hit = findStart(updates, body.code);
      return Response.json({ bot, ...(hit && { link: makeLink(hit.chatId, secret), after: hit.updateId, name: hit.name }) });
    }
    const chatId = readLink(body?.link, secret);
    if (chatId === null) return Response.json({ error: "This page is not linked to a Telegram chat" }, { status: 403 });
    const after = typeof body?.after === "number" ? body.after : 0;
    const fresh = messagesAfter(await latestUpdates(), chatId, after);
    // a voice message comes with its id, for /api/telegram/voice; empty text without one is a photo or sticker
    const messages = fresh.map((u) => (u.message!.voice ? { text: "", voiceId: u.update_id } : { text: (u.message!.text ?? "").slice(0, 2000) }));
    return Response.json({ after: fresh.at(-1)?.update_id ?? after, messages });
  } catch (e) {
    console.error("telegram poll failed", e instanceof Error ? e.message : "unknown");
    return Response.json({ error: e instanceof Error ? e.message : "Telegram failed" }, { status: 502 });
  }
}
