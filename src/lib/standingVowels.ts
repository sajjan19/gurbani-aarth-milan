// A vowel with no consonant before it is written as a carrier letter with
// the sign on it, ਅ + ਾ, and that is how the on-screen keyboard types it.
// Unicode has a character of its own for each result, though, and the text
// uses those, so the pair has to become ਆ before it will match anything.
const STANDING: Record<string, string> = {
  "ਅਾ": "ਆ", "ਅੈ": "ਐ", "ਅੌ": "ਔ",
  "ੲਿ": "ਇ", "ੲੀ": "ਈ", "ੲੇ": "ਏ",
  "ੳੁ": "ਉ", "ੳੂ": "ਊ", "ੳੋ": "ਓ",
};

export function joinStandingVowels(text: string): string {
  return text.replace(/[ਅੲੳ][\u0a3e-\u0a4c]/g, (pair) => STANDING[pair] ?? pair);
}
