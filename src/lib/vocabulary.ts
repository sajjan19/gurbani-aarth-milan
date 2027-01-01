import { getDb } from "./db";

export type VocabWord = { word: string; count: number };

declare global {
  var __gurbaniVocabulary: VocabWord[] | undefined;
  var __gurbaniPairs: Map<string, number> | undefined;
  var __gurbaniText: string | undefined;
}

// Danda/punctuation/verse-number marks that show up glued onto words in the
// phrase column (e.g. "ਸਚੁ ॥੧॥") but aren't part of the word's spelling.
const PUNCTUATION_RE = /[॥ੴ.,;:!?"'()\\]+/g;
const ONLY_DIGITS_RE = /^[੦-੯]+$/;

function loadVocabulary(): void {
  const db = getDb();
  const rows = db.prepare("SELECT phrase FROM verses").all() as { phrase: string }[];
  const counts = new Map<string, number>();
  const pairs = new Map<string, number>();
  const lines: string[] = [];
  for (const { phrase } of rows) {
    let before: string | null = null;
    const words: string[] = [];
    for (const raw of phrase.split(/\s+/)) {
      const word = raw.replace(PUNCTUATION_RE, "").trim();
      if (!word || ONLY_DIGITS_RE.test(word)) {
        before = null;
        continue;
      }
      counts.set(word, (counts.get(word) ?? 0) + 1);
      if (before) {
        const pair = `${before} ${word}`;
        pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
      }
      before = word;
      words.push(word);
    }
    lines.push(words.join(" "));
  }
  global.__gurbaniVocabulary = [...counts.entries()].map(([word, count]) => ({ word, count }));
  global.__gurbaniPairs = pairs;
  global.__gurbaniText = ` ${lines.join(" \n ")} `;
}

// Every distinct word actually used across the phrase column (the Gurmukhi
// verse text from the researcher spreadsheets), with how often each occurs
// -- built once and cached, the same pattern as getDb(), since it's
// read-only and derived from the same static database file. The count lets
// fuzzy matching prefer common words over rare ones when a roman-typed
// query is equally close to both.
export function getVocabulary(): VocabWord[] {
  if (!global.__gurbaniVocabulary) {
    loadVocabulary();
  }
  return global.__gurbaniVocabulary!;
}

/** How many times `word` comes straight after `before` in the text. */
export function timesFollowing(before: string, word: string): number {
  if (!global.__gurbaniPairs) loadVocabulary();
  return global.__gurbaniPairs!.get(`${before} ${word}`) ?? 0;
}

/** Whether these words appear, whole and in this order, in some verse. */
export function isInText(words: string[]): boolean {
  if (!global.__gurbaniText) loadVocabulary();
  return global.__gurbaniText!.includes(` ${words.join(" ")} `);
}
