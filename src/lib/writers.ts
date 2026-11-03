// Gurmukhi names for the authors BaniDB reports.
//
// BaniDB gives the writer's name in English only -- its `unicode` field is
// null and its `gurmukhi` field is legacy font-encoded ASCII ("mÚ 1"), so
// neither can be shown directly. Without this, the Hukamnama heading reads
// "Guru Nanak Dev Ji" in the middle of an otherwise Gurmukhi line.
//
// Anything not listed falls back to the English name, which is correct but
// untranslated -- better than showing nothing.

const GURMUKHI_NAMES: Record<string, string> = {
  "guru nanak dev ji": "ਗੁਰੂ ਨਾਨਕ ਦੇਵ ਜੀ",
  "guru angad dev ji": "ਗੁਰੂ ਅੰਗਦ ਦੇਵ ਜੀ",
  "guru amar das ji": "ਗੁਰੂ ਅਮਰ ਦਾਸ ਜੀ",
  "guru ram das ji": "ਗੁਰੂ ਰਾਮ ਦਾਸ ਜੀ",
  "guru arjan dev ji": "ਗੁਰੂ ਅਰਜਨ ਦੇਵ ਜੀ",
  "guru teg bahadur ji": "ਗੁਰੂ ਤੇਗ਼ ਬਹਾਦਰ ਜੀ",
  "guru tegh bahadur ji": "ਗੁਰੂ ਤੇਗ਼ ਬਹਾਦਰ ਜੀ",
  "bhagat kabir ji": "ਭਗਤ ਕਬੀਰ ਜੀ",
  "bhagat namdev ji": "ਭਗਤ ਨਾਮਦੇਵ ਜੀ",
  "bhagat ravidas ji": "ਭਗਤ ਰਵਿਦਾਸ ਜੀ",
  "bhagat farid ji": "ਬਾਬਾ ਫਰੀਦ ਜੀ",
  "sheikh farid ji": "ਬਾਬਾ ਫਰੀਦ ਜੀ",
  "baba farid ji": "ਬਾਬਾ ਫਰੀਦ ਜੀ",
  "bhagat trilochan ji": "ਭਗਤ ਤ੍ਰਿਲੋਚਨ ਜੀ",
  "bhagat dhanna ji": "ਭਗਤ ਧੰਨਾ ਜੀ",
  "bhagat beni ji": "ਭਗਤ ਬੇਣੀ ਜੀ",
};

export function writerInGurmukhi(englishName: string): string {
  if (!englishName) return "";
  // Loose key so a stray double space or different casing still matches.
  const key = englishName.toLowerCase().replace(/\s+/g, " ").trim();
  return GURMUKHI_NAMES[key] ?? englishName;
}
