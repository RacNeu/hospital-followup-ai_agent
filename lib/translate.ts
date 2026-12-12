/** Languages a nurse can read messages in (Vietnamese left out: accents came back garbled in 1 of 4 test runs). Codes are the only values the translate route accepts. */
export const LANGS = {
  en: "English",
  es: "Spanish",
  tl: "Tagalog",
  ar: "Arabic",
  zh: "Chinese (Simplified)",
  fr: "French",
  ht: "Haitian Creole",
  hi: "Hindi",
  id: "Indonesian",
  ja: "Japanese",
  ko: "Korean",
  ms: "Malay",
  pt: "Portuguese",
  ru: "Russian",
} as const;

export type Lang = keyof typeof LANGS;

export const isLang = (x: unknown): x is Lang => typeof x === "string" && Object.hasOwn(LANGS, x);

/** The model sometimes hands the source straight back; that must never be labelled a translation. */
export const isUnchanged = (source: string, translation: string) => source.trim() === translation.trim();

const numbers = (s: string) => (s.replace(/(\d):00\b/g, "$1").match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => Number(n.replace(",", ".")));

/**
 * True when every number in the source is also in the translation, so a changed weight or dose never passes silently.
 * shortcut: "1,000" vs "1000" and "8 pm" vs "20:00" raise a false warning, which only asks the nurse to look.
 */
export function numbersKept(source: string, translation: string): boolean {
  const out = new Set(numbers(translation));
  return numbers(source).every((n) => out.has(n));
}
