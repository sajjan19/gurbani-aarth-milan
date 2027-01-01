// How an English query reads, shared by the search (which builds a full-text
// query from it) and the results (which highlight the words that matched),
// so what is marked is always what was found.

// Longer words also match their endings, so "love" finds "loves" and "loved".
// Short ones only take a plural "s": "sin" matching "since" would bury the
// real results.
const PREFIX_MIN_LENGTH = 4;

export function translationWords(query: string): string[] {
  return [...new Set(query.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [])];
}

function ftsTerm(word: string): string {
  // Words are letters and digits only, so quoting needs no escaping.
  return word.length >= PREFIX_MIN_LENGTH ? `"${word}"*` : `("${word}" OR "${word}s")`;
}

/** Every word, anywhere in the translation. */
export function ftsAllWords(words: string[]): string {
  return words.map(ftsTerm).join(" AND ");
}

/** The words together, in the order typed. */
export function ftsExactPhrase(query: string): string {
  const words = query.toLowerCase().normalize("NFC").match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return `"${words.join(" ")}"`;
}

const EDGE_BEFORE = "(?<![\\p{L}\\p{M}\\p{N}])";
const EDGE_AFTER = "(?![\\p{L}\\p{M}\\p{N}])";

/** Matches the same words the search did, one capture group per match. */
export function translationPattern(words: string[]): RegExp | null {
  if (words.length === 0) return null;
  const alternatives = [...words]
    .sort((a, b) => b.length - a.length)
    .map((w) => (w.length >= PREFIX_MIN_LENGTH ? `${w}[\\p{L}\\p{M}\\p{N}]*` : `${w}s?`));
  return new RegExp(`${EDGE_BEFORE}(${alternatives.join("|")})${EDGE_AFTER}`, "giu");
}

/** Whether one translation contains every word. */
export function matchesAllWords(text: string, words: string[]): boolean {
  return words.length > 0 && words.every((w) => translationPattern([w])!.test(text));
}
