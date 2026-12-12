// shortcut: a word list for the three languages the sample patients speak. It only warns the nurse; it never blocks or rewrites.
const VERDICTS = [
  // English
  "stable|steady|normal|all good|on track|under control",
  "(?:is|are|looks?|seems?|remains?|stays?|doing) (?:all |just |very |still )*(?:fine|good|great|well|okay|ok)(?! (?:news|to|that|idea))",
  "nothing to worry|no need to worry|(?:do not|don['’]t) worry",
  // Spanish
  "estables?|normales|bajo control|todo (?:está |va |sigue )?(?:muy )?bien|(?:está|va|sigue) (?:muy )?bien|no se preocupe|nada de qué preocuparse",
  // Tagalog
  "matatag|(?:huwag|wag) (?:po |na |kayong? |kang )*mag-?alala|walang (?:po |dapat )*(?:ipag-?alala|ikabahala)|maayos (?:po |naman |na )*ang (?:inyong )?(?:lagay|kalagayan|timbang|kalusugan)",
].join("|");
const PATTERN = new RegExp(`(?<!\\p{L})(?:${VERDICTS})(?!\\p{L})`, "iu");

/** True when a message gives a verdict on the patient's health ("your weight is stable"), which only the nurse may decide to say. */
export const reassures = (text: string) => PATTERN.test(text);
