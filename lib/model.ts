import { APICallError } from "ai";

export const MAIN = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
/** Free like the main model, and Google counts its request limit separately. */
export const BACKUP = "gemini-3.1-flash-lite";

/** Speech models: about a second for a voice message, where the general ones took 40 seconds or more. */
export const SPEECH = ["gemini-transcribe-1", "gemini-3.5-transcribe"];

export const AI_BUSY = "The AI service is busy right now. Wait a few seconds, then try again.";
export const AI_FAILED = "The AI service could not answer. Try again.";

const isBusy = (e: unknown) =>
  APICallError.isInstance(e) ? e.statusCode === 429 || (e.statusCode ?? 0) >= 500 : e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");

/**
 * Asks the main model, then the backup, then each once more after a pause. Call the model with maxRetries: 0,
 * because waiting for a busy model is slower than asking the other one.
 */
export async function withBackup<T>(ask: (model: string, signal: AbortSignal) => Promise<T>, { models = [MAIN, BACKUP], timeoutMs = 20_000, pauseMs = 4000 } = {}): Promise<T> {
  let last: unknown;
  for (const round of [0, 1]) {
    if (round > 0) await new Promise((r) => setTimeout(r, pauseMs));
    for (const model of models) {
      try {
        return await ask(model, AbortSignal.timeout(timeoutMs));
      } catch (e) {
        last = e;
        console.error(`${model} failed`, e instanceof Error ? e.message.slice(0, 200) : e);
      }
    }
    if (!isBusy(last)) break;
  }
  throw new Error(isBusy(last) ? AI_BUSY : AI_FAILED);
}
