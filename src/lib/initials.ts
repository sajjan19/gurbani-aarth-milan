/** The letter a word counts as in a first-letter search; null for a bare ॥. */
function initialOf(word: string): string | null {
  return word.match(/[\u0a00-\u0a7fA-Za-z]/)?.[0] ?? null;
}

export function computeInitials(phrase: string): string[] {
  return phrase
    .split(/\s+/)
    .map(initialOf)
    .filter((letter) => letter !== null);
}

/** The stretch of a verse whose words begin with these letters, in order. */
export function matchInitials(phrase: string, letters: string): string | null {
  const words = [...phrase.matchAll(/\S+/g)]
    .map((m) => ({ letter: initialOf(m[0]), start: m.index, end: m.index + m[0].length }))
    .filter((w) => w.letter !== null);
  const at = words.map((w) => w.letter).join("").indexOf(letters);
  if (at === -1 || !letters) return null;
  return phrase.slice(words[at].start, words[at + letters.length - 1].end);
}
