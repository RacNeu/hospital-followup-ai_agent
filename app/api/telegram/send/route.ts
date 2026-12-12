import { readLink, sendMessage } from "@/lib/telegram";

/** Sends text to the linked chat only. The page calls this for check-in questions, fixed safety texts and replies a nurse approved. */
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_BOT_TOKEN;
  if (!secret) return Response.json({ error: "Telegram is not set up here" }, { status: 503 });
  const body = (await req.json().catch(() => null)) as { link?: unknown; text?: unknown } | null;
  const chatId = readLink(body?.link, secret);
  if (chatId === null) return Response.json({ error: "This page is not linked to a Telegram chat" }, { status: 403 });
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 4000) return Response.json({ error: "text must be 1 to 4000 characters" }, { status: 400 });
  try {
    await sendMessage(chatId, text);
    return Response.json({ ok: true });
  } catch (e) {
    console.error("telegram send failed", e instanceof Error ? e.message : "unknown");
    return Response.json({ error: e instanceof Error ? e.message : "Telegram failed" }, { status: 502 });
  }
}
