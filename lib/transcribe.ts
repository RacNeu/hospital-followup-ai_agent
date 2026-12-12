import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { SPEECH, withBackup } from "./model";
import { LANGUAGE_NAMES } from "./seed";

/** Voice message to text, in the language it was spoken. Empty when there is no speech. */
export async function transcribe(data: Uint8Array, mediaType: string, language: string): Promise<string> {
  const text = await withBackup(async (model, abortSignal) => {
    const result = await generateText({
      model: google(model),
      maxRetries: 0,
      abortSignal,
      messages: [
        {
          role: "user",
          content: [
            { type: "file", mediaType, data },
            {
              type: "text",
              text: `Transcribe this voice message from a patient. It is most likely in ${LANGUAGE_NAMES[language] ?? "English"}. Write exactly what they said in the language they spoke, with numbers as digits. Output only the transcript. If there is no speech, output an empty string.`,
            },
          ],
        },
      ],
    });
    return result.text;
  }, { models: SPEECH });
  return text.trim();
}
