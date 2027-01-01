import { commonSpelling, commonSpellingsStarting } from "./commonSpellings";
import { soundDistance, soundOfGurmukhi, soundOfRoman } from "./romanSound";
import { transliteratePhonetic } from "./transliterate";
import { getVocabulary, isInText, timesFollowing } from "./vocabulary";

const LATIN_RE = /[A-Za-z]/;

// Whole phrases that are typed as one unit, with the spaces anywhere, and
// that the word-by-word reading below cannot arrive at: ੴ is a symbol
// rather than a word, and the greeting is not itself a line of Gurbani.
const KNOWN_PHRASES: { gurmukhi: string; romans: string[] }[] = [
  {
    gurmukhi: "ੴ",
    romans: ["ikonkar", "ekonkar", "ikongkar", "ekongkar", "ikoankar", "ekoankar", "ikaunkar", "ekaunkar"],
  },
  { gurmukhi: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ", romans: ["satsriakal", "sasriakal", "satshriakal", "satsirakal", "sasrikal"] },
];
// Close enough to be a spelling of the phrase, not a different one.
const KNOWN_PHRASE_LIMIT = 0.45;

function knownPhrase(query: string): string | null {
  const sound = soundOfRoman(query.replace(/\s+/g, ""));
  for (const { gurmukhi, romans } of KNOWN_PHRASES) {
    if (romans.some((r) => soundDistance(sound, soundOfRoman(r), KNOWN_PHRASE_LIMIT) <= KNOWN_PHRASE_LIMIT)) {
      return gurmukhi;
    }
  }
  return null;
}

type SoundWord = { word: string; sound: string; commonness: number };

declare global {
  var __gurbaniSounds: SoundWord[] | undefined;
}

// Every word of the text with how it sounds: built once, like the
// vocabulary it comes from.
function soundWords(): SoundWord[] {
  global.__gurbaniSounds ??= getVocabulary().map(({ word, count }) => ({
    word,
    sound: soundOfGurmukhi(word),
    commonness: Math.log2(count + 1),
  }));
  return global.__gurbaniSounds;
}

// How far being a common word makes up for not sounding quite the same.
// Enough to settle near ties, too little to turn one word into another.
const COMMONNESS_WEIGHT = 0.06;
// A wrong first sound is a worse sign than a wrong one later on.
const FIRST_SOUND_PENALTY = 0.25;

type Reading = { word: string; distance: number; score: number };

function limitFor(sound: string): number {
  return Math.min(1.4, 0.3 + 0.16 * sound.length);
}

function readings(roman: string, { asPrefix = false, max = 8 } = {}): Reading[] {
  const sound = soundOfRoman(roman);
  if (!sound) return [];
  const limit = limitFor(sound);

  const found: Reading[] = [];
  for (const { word, sound: wordSound, commonness } of soundWords()) {
    // Written-but-silent sounds make the Gurmukhi side up to twice as long.
    if (!asPrefix && (wordSound.length > sound.length * 2 + 2 || wordSound.length * 2 + 1 < sound.length)) continue;
    const distance = soundDistance(sound, wordSound, limit, asPrefix);
    if (distance > limit) continue;
    const firstSound = wordSound[0] === sound[0] ? 0 : FIRST_SOUND_PENALTY * Math.min(1, distance * 2);
    found.push({ word, distance, score: distance + firstSound - COMMONNESS_WEIGHT * commonness });
  }
  found.sort((a, b) => a.score - b.score);

  const known = commonSpelling(roman);
  if (known) {
    const best = found[0]?.score ?? 0;
    return [
      { word: known, distance: 0, score: best - 0.5 },
      ...found.filter((r) => r.word !== known).slice(0, max - 1),
    ];
  }
  return found.slice(0, max);
}

// Words that really do stand next to each other somewhere in the text are
// far likelier to be what was meant than two that never do.
const ADJACENT_BONUS = 0.45;
// Reading two typed words as one ("sat naam" as ਸਤਿਨਾਮੁ) has to earn it.
const JOIN_COST = 0.35;
// ...unless run together it is a spelling everyone knows, like "wahe guru".
const KNOWN_JOIN_COST = -0.8;
// Three or more words that make up an actual line are better still.
const LINE_BONUS = 0.7;

type Path = { words: string[]; score: number; distance: number };

/** The likeliest readings of a whole query, best first. */
export function readPhrase(tokens: string[]): Path[] {
  const KEEP = 40;
  // paths[i] covers the first i typed words.
  const paths: Path[][] = [[{ words: [], score: 0, distance: 0 }]];

  for (let end = 1; end <= tokens.length; end++) {
    const reached: Path[] = [];
    for (const start of end > 1 ? [end - 1, end - 2] : [0]) {
      const typed = tokens.slice(start, end);
      const joined = typed.length > 1;
      const joinCost = commonSpelling(typed.join("")) ? KNOWN_JOIN_COST : JOIN_COST;
      if (joined && !typed.every((t) => LATIN_RE.test(t))) continue;

      let options: Reading[];
      if (!LATIN_RE.test(typed[0])) {
        options = [{ word: typed[0], distance: 0, score: 0 }];
      } else {
        options = readings(typed.join(""), { max: joined ? 4 : 12 });
        // Nothing in the text sounds like it: spell it out as it was typed.
        if (options.length === 0 && !joined) {
          options = [{ word: transliteratePhonetic(typed[0]), distance: Infinity, score: 2.5 }];
        }
      }

      for (const path of paths[start]) {
        const before = path.words[path.words.length - 1];
        for (const option of options) {
          const adjacent = before !== undefined && timesFollowing(before, option.word) > 0;
          reached.push({
            words: [...path.words, option.word],
            distance: path.distance + option.distance,
            // A join covers two typed words with one, so it forgoes one
            // word's share of the commonness and adjacency credit.
            score: path.score + option.score + (joined ? joinCost - ADJACENT_BONUS : 0) - (adjacent ? ADJACENT_BONUS : 0),
          });
        }
      }
    }
    reached.sort((a, b) => a.score - b.score);
    paths[end] = reached.slice(0, KEEP);
  }
  const complete = paths[tokens.length];
  if (tokens.length < 3) return complete;
  return complete
    .map((path) => (isInText(path.words) ? { ...path, score: path.score - LINE_BONUS } : path))
    .sort((a, b) => a.score - b.score);
}

export type SuggestResult = {
  // Best overall interpretation -- what gets searched and shown as
  // "Showing results for".
  primary: string;
  // False when another reading was nearly as likely, which is when the
  // results page offers it as "Did you mean".
  exact: boolean;
  // Other plausible readings of the whole query, best first. Kept short.
  alternates: string[];
};

// Another reading is worth offering only if it is about as good a match...
const ALTERNATE_MARGIN = 0.4;

// ...and would find something else: the search matches the start of each
// word, and ਨਾਮੁ, ਨਾਮਿ and ਨਾਮ are one word to someone typing "naam".
export function sameToReader(a: string, b: string): boolean {
  const bare = (s: string) => s.replace(/[ਿੁ](?=\s|$)/g, "");
  return bare(a) === bare(b);
}

/**
 * The Gurmukhi a roman-typed query means, read as words actually used in the
 * Guru Granth Sahib -- so "satnam" finds ਸਤਿਨਾਮੁ, as it is spelled, rather than
 * the literal ਸਤਨਾਮ. Null if there are no roman letters in it.
 */
export function suggestGurmukhi(rawQuery: string): SuggestResult | null {
  if (!LATIN_RE.test(rawQuery)) return null;
  const trimmed = rawQuery.trim();

  const phrase = knownPhrase(trimmed);
  if (phrase) return { primary: phrase, exact: true, alternates: [] };

  const [best, ...others] = readPhrase(trimmed.split(/\s+/));
  const primary = best.words.join(" ");
  const alternates: string[] = [];
  for (const other of others) {
    if (other.score > best.score + ALTERNATE_MARGIN || alternates.length === 2) break;
    const reading = other.words.join(" ");
    if (![primary, ...alternates].some((r) => sameToReader(r, reading))) alternates.push(reading);
  }
  return { primary, exact: alternates.length === 0, alternates };
}

/** Words of the text that a half-typed word could become, likeliest first. */
export function completions(typed: string, max: number): { word: string; score: number }[] {
  if (!LATIN_RE.test(typed)) {
    return getVocabulary()
      .filter(({ word }) => word.startsWith(typed))
      .map(({ word, count }) => ({ word, score: -COMMONNESS_WEIGHT * Math.log2(count + 1) }))
      .sort((a, b) => a.score - b.score)
      .slice(0, max);
  }
  const scores = new Map<string, number>();
  const consider = (word: string, score: number) => {
    if (score < (scores.get(word) ?? Infinity)) scores.set(word, score);
  };
  // A word that already fits as it stands outranks one still to finish.
  for (const r of readings(typed, { max })) consider(r.word, r.score - 0.1);
  for (const r of readings(typed, { asPrefix: true, max })) consider(r.word, r.score);
  // "wahe" is on its way to "waheguru" whatever else it resembles.
  if (typed.length >= 3) {
    const best = Math.min(0, ...scores.values());
    for (const word of commonSpellingsStarting(typed)) consider(word, best + 0.01);
  }
  return [...scores].map(([word, score]) => ({ word, score })).sort((a, b) => a.score - b.score).slice(0, max);
}
