import { getDb } from "./db";
import { completions, readPhrase, sameToReader, suggestGurmukhi } from "./gurmukhiSuggest";
import { transliterateLetters } from "./transliterate";
import { isInText, timesFollowing } from "./vocabulary";

// About six show at once; the rest are a scroll away.
const MAX_SUGGESTIONS = 20;
const MAX_VERSES = 40;

// Ways to finish what is being typed in the search box. Everything offered
// is in the text, so choosing one never leads to an empty page.

// How much a pairing's frequency in the text counts against how well each
// word fits what was typed.
const PAIR_WEIGHT = 0.15;

export function suggestPhrases(typed: string): string[] {
  const tokens = typed.trim().split(/\s+/);
  const last = tokens[tokens.length - 1];
  const earlier = tokens.slice(0, -1);

  const found: string[] = [];
  const offer = (phrase: string) => {
    if (!found.some((f) => sameToReader(f, phrase))) found.push(phrase);
  };

  if (earlier.length === 0) {
    for (const { word } of completions(last, 40)) offer(word);
    return found.slice(0, MAX_SUGGESTIONS);
  }

  // What it means as it stands, when that runs two typed words into one.
  const whole = suggestGurmukhi(typed)?.primary.split(" ");
  if (whole && whole.length < tokens.length && isInText(whole)) offer(whole.join(" "));

  const endings = completions(last, 400);
  const candidates: { words: string[]; score: number }[] = [];
  for (const { words, score } of readPhrase(earlier).slice(0, 20)) {
    const before = words[words.length - 1];
    for (const ending of endings) {
      const times = timesFollowing(before, ending.word);
      if (times === 0) continue;
      candidates.push({
        words: [...words, ending.word],
        score: score + ending.score - PAIR_WEIGHT * Math.log2(times + 1),
      });
    }
  }
  candidates.sort((x, y) => x.score - y.score);
  // Two words that follow each other are in the text by definition; any
  // more have to be looked up, so only the likeliest are.
  for (const { words } of candidates.slice(0, 30)) {
    if (found.length >= MAX_SUGGESTIONS) break;
    if (words.length === 2 || isInText(words)) offer(words.join(" "));
  }
  return found;
}

/** A verse offered for its first letters; `q` is the search that finds it. */
export type VerseSuggestion = { q: string; phrase: string; page: number };

// What each letter may stand for at the start of a word, beyond its strict
// reading. Someone typing "a" may well be thinking of ਆ, and "t" of ਟ. The
// bare vowel bearers on the Gurmukhi keyboard never begin a word themselves.
const SOUNDS_LIKE: Record<string, string> = {
  a: "ਅਆਐਔ", i: "ਇਈ", e: "ਏਇਈਐ", u: "ਉਊ", o: "ਓਔਉੴ",
  k: "ਕਖ", g: "ਗਘ", c: "ਚਛ", j: "ਜਝ", z: "ਜ", t: "ਤਟਥਠ", d: "ਦਡਧਢ",
  n: "ਨਣ", p: "ਪਫ", f: "ਫ", b: "ਬਭ", r: "ਰੜ", v: "ਵ", w: "ਵ", s: "ਸ", l: "ਲ", h: "ਹ", m: "ਮ", y: "ਯ",
  "ਅ": "ਅਆਐਔ", "ੲ": "ਇਈਏ", "ੳ": "ਉਊਓ",
};

// Shorter lines are headings, whose few letters begin hundreds of verses.
const MIN_WORDS = 4;

/** Verses whose words begin with the letters typed, in order. */
export function suggestVerses(typed: string): VerseSuggestion[] {
  // Letters and digits only, so nothing typed can act as a wildcard.
  const letters = typed.match(/[\p{L}\p{N}]/gu) ?? [];
  if (letters.length === 0) return [];
  const strict = letters.map((letter) => transliterateLetters(letter)).join("");
  const loose = letters
    .map((letter) => `[${transliterateLetters(letter)}${SOUNDS_LIKE[letter.toLowerCase()] ?? ""}]`)
    .join("");

  const matching = getDb().prepare(
    `SELECT phrase_initials_compact AS q, phrase, page FROM verses
     WHERE phrase_initials_compact GLOB ? AND length(phrase_initials_compact) >= ${MIN_WORDS}
     ORDER BY page, verse LIMIT ${MAX_VERSES * 2}`
  );
  const found = new Map<string, VerseSuggestion>();
  // As typed first, then by sound, then from partway through a line, once
  // there are enough letters for that to mean something.
  const patterns = [`${strict}*`, `${loose}*`, ...(letters.length >= 3 ? [`*${strict}*`] : [])];
  for (const pattern of patterns) {
    for (const verse of matching.all(pattern) as VerseSuggestion[]) {
      if (found.size >= MAX_VERSES) return [...found.values()];
      if (!found.has(verse.q)) {
        found.set(verse.q, { ...verse, phrase: verse.phrase.replace(/^[॥।\s]+/, "") });
      }
    }
  }
  return [...found.values()];
}

type EnglishWord = { word: string; verses: number };

declare global {
  var __gurbaniEnglishWords: EnglishWord[] | undefined;
}

// Every word the English researchers use in at least three verses, most
// used first. Rarer ones are largely typing slips and line references.
function englishWords(): EnglishWord[] {
  if (!global.__gurbaniEnglishWords) {
    const db = getDb();
    // A temporary view of the index, held in memory: the file is read-only.
    db.exec("CREATE VIRTUAL TABLE IF NOT EXISTS temp.english_vocab USING fts5vocab(main, translations_fts, row)");
    global.__gurbaniEnglishWords = (
      db
        .prepare("SELECT term AS word, doc AS verses FROM temp.english_vocab WHERE doc >= 3 ORDER BY doc DESC")
        .all() as EnglishWord[]
    ).filter(({ word }) => /^[a-z]{3,}$/.test(word));
  }
  return global.__gurbaniEnglishWords;
}

export function suggestEnglish(typed: string): string[] {
  const tokens = typed.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const last = tokens[tokens.length - 1];
  if (!last) return [];
  const earlier = tokens.slice(0, -1);
  const endings = englishWords().filter(({ word }) => word.startsWith(last));
  if (earlier.length === 0) return endings.slice(0, MAX_SUGGESTIONS).map(({ word }) => word);

  const count = getDb().prepare("SELECT count(*) FROM translations_fts WHERE translations_fts MATCH ?").pluck();
  return endings
    .slice(0, 25)
    .map(({ word }) => {
      const phrase = [...earlier, word].join(" ");
      // Letters and digits only, so quoting needs no escaping.
      return { phrase, verses: count.get(`"${phrase}"`) as number };
    })
    .filter(({ verses }) => verses > 0)
    .sort((a, b) => b.verses - a.verses)
    .slice(0, MAX_SUGGESTIONS)
    .map(({ phrase }) => phrase);
}

// Slips of the finger and of spelling: a letter missed, added, swapped with
// its neighbour or mistaken for another each count as one.
function slips(a: string, b: string, limit: number): number {
  if (Math.abs(a.length - b.length) > limit) return Infinity;
  const rows = [Array.from({ length: b.length + 1 }, (_, j) => j)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + same);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1);
      }
    }
    if (Math.min(...row) > limit) return Infinity;
    rows.push(row);
  }
  return rows[a.length][b.length];
}

/** Words the researchers use that `word` was probably meant to be. */
function respell(word: string): string[] {
  const limit = word.length <= 4 ? 1 : word.length <= 7 ? 2 : 3;
  const close = englishWords()
    .map(({ word: known, verses }) => {
      const count = slips(word, known, limit);
      // The first letter is seldom the one that is wrong.
      return { known, score: count + (known[0] === word[0] ? 0 : 0.7) - 0.1 * Math.log2(verses) };
    })
    .filter(({ score }) => Number.isFinite(score))
    .sort((a, b) => a.score - b.score);
  // Others only if they are nearly as close as the closest.
  return close
    .filter(({ score }) => score < close[0].score + 0.9)
    .slice(0, 3)
    .map(({ known }) => known);
}

/** Other spellings to offer for an English search, likeliest first. */
export function respellEnglish(query: string): string[] {
  const tokens = query.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  // Each respelled word is scanned for in turn, so stop at a sentence.
  if (tokens.length === 0 || tokens.length > 6) return [];
  const known = new Set(englishWords().map(({ word }) => word));
  const choices = tokens.map((token) => (token.length < 3 || known.has(token) ? [token] : respell(token)));
  if (choices.some((c) => c.length === 0)) return [];

  const best = choices.map((c) => c[0]);
  const offers = [best.join(" ")];
  // The next-best readings, changing one word at a time.
  choices.forEach((c, i) =>
    c.slice(1).forEach((other) => offers.push(best.map((w, j) => (j === i ? other : w)).join(" ")))
  );
  return offers.filter((offer) => offer !== tokens.join(" "));
}
