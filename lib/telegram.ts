import { createHmac, timingSafeEqual } from "node:crypto";

export type Update = {
  update_id: number;
  message?: {
    chat: { id: number; type: string };
    from?: { first_name?: string };
    text?: string;
    voice?: { file_id: string; mime_type?: string; file_size?: number };
  };
};

const sign = (chatId: number, secret: string) => createHmac("sha256", secret).update(`homeward-chat:${chatId}`).digest("hex");

/** Proof that a page was linked to this chat. The page keeps it; without it nobody can read or message the chat. */
export const makeLink = (chatId: number, secret: string) => `${chatId}.${sign(chatId, secret)}`;

export function readLink(link: unknown, secret: string): number | null {
  const m = typeof link === "string" ? link.match(/^(\d{1,16})\.([0-9a-f]{64})$/) : null;
  if (!m) return null;
  const chatId = Number(m[1]);
  return timingSafeEqual(Buffer.from(m[2], "hex"), Buffer.from(sign(chatId, secret), "hex")) ? chatId : null;
}

/** The private chat that pressed Start with this page's one-time code. */
export function findStart(updates: Update[], code: string): { chatId: number; updateId: number; name: string } | null {
  const hit = updates.findLast((u) => u.message?.chat.type === "private" && u.message.text === `/start ${code}`);
  return hit ? { chatId: hit.message!.chat.id, updateId: hit.update_id, name: hit.message!.from?.first_name ?? "Someone" } : null;
}

export const messagesAfter = (updates: Update[], chatId: number, after: number) =>
  updates.filter((u) => u.message?.chat.id === chatId && u.update_id > after && !u.message.text?.startsWith("/"));

async function call<T>(method: string, body: object = {}): Promise<T> {
  let data: { ok: boolean; result: T; description?: string; error_code?: number };
  try {
    const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
    data = await res.json();
  } catch {
    // the original error can carry the request URL, which contains the bot token
    throw new Error("Could not reach Telegram");
  }
  if (!data.ok) throw Object.assign(new Error(`Telegram: ${data.description ?? "request failed"}`), { code: data.error_code });
  return data.result;
}

let botName: string | undefined;
export const botUsername = async () => (botName ??= (await call<{ username: string }>("getMe")).username);

export const sendMessage = (chatId: number, text: string) => call("sendMessage", { chat_id: chatId, text });

let recent: { at: number; updates: Promise<Update[]> } | undefined;

/**
 * The bot's last 100 messages. Nothing is stored here: Telegram keeps them for 24 hours and each page remembers its place.
 * shortcut: a page more than 100 messages behind misses some. Use a webhook and a database if many people chat at once.
 */
export function latestUpdates(): Promise<Update[]> {
  if (recent && Date.now() - recent.at < 1000) return recent.updates; // pages polling together share one request
  const updates = call<Update[]>("getUpdates", { offset: -100, timeout: 0, allowed_updates: ["message"] }).catch((e) => {
    if (e.code === 409) return []; // another server asked at the same moment; the next poll gets them
    throw e;
  });
  recent = { at: Date.now(), updates };
  return updates;
}

export async function downloadVoice(fileId: string): Promise<Uint8Array> {
  const { file_path } = await call<{ file_path: string }>("getFile", { file_id: fileId });
  try {
    const res = await fetch(`https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${file_path}`, { signal: AbortSignal.timeout(15_000) });
    if (!res.ok) throw new Error();
    return new Uint8Array(await res.arrayBuffer());
  } catch {
    throw new Error("Could not download the voice message"); // same reason as above: never surface the URL
  }
}
