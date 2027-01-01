// How a Gurmukhi word sounds and how a roman spelling sounds, written in one
// shared alphabet so the two can be compared directly. Comparing sounds
// rather than letters is what lets "kartar" and "kartaar" both land on
// ਕਰਤਾਰ: roman spellings drop and double vowels freely, leave out the short
// signs at the end of a word altogether, and rarely mark ਟ from ਤ.
//
// One character per sound:
//   consonants  k K g G c C j J t T d D n p f b B m y r l v s S z h
//               (capitals are the breathy partner: K is ਖ, T is ਥ)
//   x X q Q     ਟ ਠ ਡ ਢ, which roman spelling seldom tells from ਤ ਥ ਦ ਧ
//   R           ੜ, typed as either "r" or "d"
//   N           a nasal mark (ਂ ੰ)
//   a A i I u U e o
//   ~           the short "a" Gurmukhi does not write
//   1 2         a ਿ or ੁ ending a word, which is written but not said

const CONSONANTS: Record<string, string> = {
  ਸ: "s", ਹ: "h", ਕ: "k", ਖ: "K", ਗ: "g", ਘ: "G", ਙ: "n", ਚ: "c", ਛ: "C", ਜ: "j", ਝ: "J", ਞ: "n",
  ਟ: "x", ਠ: "X", ਡ: "q", ਢ: "Q", ਣ: "n", ਤ: "t", ਥ: "T", ਦ: "d", ਧ: "D", ਨ: "n",
  ਪ: "p", ਫ: "f", ਬ: "b", ਭ: "B", ਮ: "m", ਯ: "y", ਰ: "r", ਲ: "l", ਵ: "v", ੜ: "R", "ੵ": "y",
};
const INDEPENDENT_VOWELS: Record<string, string> = {
  ਅ: "a", ਆ: "A", ਇ: "i", ਈ: "I", ਉ: "u", ਊ: "U", ਏ: "e", ਐ: "ai", ਓ: "o", ਔ: "au",
};
const VOWEL_SIGNS: Record<string, string> = {
  "ਾ": "A", "ਿ": "i", "ੀ": "I", "ੁ": "u", "ੂ": "U", "ੇ": "e", "ੈ": "ai", "ੋ": "o", "ੌ": "au",
};
const VIRAMA = "੍";
const NUKTA = "਼";

export function soundOfGurmukhi(word: string): string {
  const chars = [...word.normalize("NFD")].filter((ch) => ch !== "ੱ");
  let sound = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const last = i === chars.length - 1;
    if (ch in VOWEL_SIGNS) {
      if (last && ch === "ਿ") sound += "1";
      else if (last && ch === "ੁ") sound += "2";
      else sound += VOWEL_SIGNS[ch];
    } else if (ch in INDEPENDENT_VOWELS) {
      sound += INDEPENDENT_VOWELS[ch];
    } else if (ch === "ਂ" || ch === "ੰ") {
      sound += "N";
    } else if (ch in CONSONANTS) {
      let c = CONSONANTS[ch];
      let next = chars[i + 1];
      if (next === NUKTA) {
        if (ch === "ਸ") c = "S";
        if (ch === "ਜ") c = "z";
        i++;
        next = chars[i + 1];
      }
      sound += c;
      if (next !== undefined && !(next in VOWEL_SIGNS) && next !== VIRAMA && next !== "ੵ") sound += "~";
    }
  }
  return sound;
}

// Longest first, since "chh" must not be read as "ch" + "h".
const ROMAN_UNITS: [string, string][] = [
  ["chh", "C"], ["kh", "K"], ["gh", "G"], ["ch", "c"], ["jh", "J"], ["th", "T"], ["dh", "D"],
  ["ph", "f"], ["bh", "B"], ["sh", "S"], ["aa", "A"], ["ee", "I"], ["ii", "I"], ["oo", "U"], ["uu", "U"],
  ["a", "a"], ["b", "b"], ["c", "k"], ["d", "d"], ["e", "e"], ["f", "f"], ["g", "g"], ["h", "h"], ["i", "i"],
  ["j", "j"], ["k", "k"], ["l", "l"], ["m", "m"], ["n", "n"], ["o", "o"], ["p", "p"], ["q", "k"], ["r", "r"],
  ["s", "s"], ["t", "t"], ["u", "u"], ["v", "v"], ["w", "v"], ["x", "ks"], ["y", "y"], ["z", "z"],
];

export function soundOfRoman(word: string): string {
  const text = word.toLowerCase();
  let sound = "";
  for (let i = 0; i < text.length; ) {
    const unit = ROMAN_UNITS.find(([roman]) => text.startsWith(roman, i));
    if (!unit) {
      i++;
      continue;
    }
    // "satt": a doubled consonant is one sound, except that "punn" and
    // "mann" are how ਪੁੰਨ and ਮੰਨ are spelled.
    if (text.startsWith("nn", i)) {
      sound += "Nn";
      i += 2;
      continue;
    }
    if (!("aeiou".includes(text[i])) && sound.endsWith(unit[1])) {
      i += unit[0].length;
      continue;
    }
    sound += unit[1];
    i += unit[0].length;
  }
  return sound;
}

// What it costs to hear one sound as another. Anything not listed is a
// different sound altogether.
const DIFFERENT_CONSONANT = 1.3;
const DIFFERENT_VOWEL = 0.7;
const VOWEL_FOR_CONSONANT = 1.6;
const VOWELS = "aAiIuUeo~12";

const ALIKE: [string, number][] = [
  // Vowel length is hardly ever spelled reliably.
  ["aA", 0.15], ["iI", 0.12], ["uU", 0.12], ["a~", 0], ["A~", 0.4],
  ["ie", 0.25], ["Ie", 0.4], ["uo", 0.3], ["Uo", 0.4], ["ae", 0.35], ["ao", 0.5], ["ai", 0.5], ["au", 0.5],
  ["~e", 0.3], ["~i", 0.45], ["~u", 0.4], ["~o", 0.5],
  // A vowel typed at the end was heard, so it is more likely a long one.
  ["i1", 0.22], ["e1", 0.35], ["I1", 0.35], ["u2", 0.12], ["o2", 0.35], ["U2", 0.25], ["a1", 0.8], ["a2", 0.8],
  // ਟ and ਤ and their like are both "t" to most people typing.
  ["tx", 0.12], ["TX", 0.12], ["dq", 0.12], ["DQ", 0.12], ["tX", 0.4], ["Tx", 0.4], ["dQ", 0.4], ["Dq", 0.4],
  // The breath is often left out.
  ["kK", 0.4], ["gG", 0.4], ["cC", 0.15], ["jJ", 0.4], ["tT", 0.4], ["dD", 0.4], ["bB", 0.4], ["pf", 0.5],
  ["sS", 0.05], ["jz", 0.1], ["dr", 0.9], ["rq", 0.4], ["Rr", 0.1], ["Rd", 0.2], ["Rq", 0.2], ["RD", 0.4],
  // Older and newer forms of the same word: ਬੀਚਾਰ/ਵੀਚਾਰ, ਪਰਗਾਸ/ਪ੍ਰਕਾਸ.
  ["bv", 0.3], ["Bv", 0.6], ["kg", 0.6], ["Ks", 0.9], ["SK", 0.6],
  ["nN", 0], ["mN", 0.15], ["nm", 0.9],
  ["yi", 0.1], ["yI", 0.15], ["y1", 0.2], ["ye", 0.4], ["vu", 0.15], ["vU", 0.3], ["vo", 0.3], ["v2", 0.3], ["jy", 0.6],
];

// Sounds present in one and missing from the other.
const DROPPED: Record<string, number> = {
  "~": 0.04, "1": 0.03, "2": 0.03, N: 0.3, a: 0.4, i: 0.4, u: 0.45, e: 0.7, o: 0.7, A: 0.75, I: 0.7, U: 0.7,
  h: 0.5, y: 0.5, v: 0.8,
};
const DROPPED_CONSONANT = 1;

const SIZE = 128;
const swapCost = new Float32Array(SIZE * SIZE);
const dropCost = new Float32Array(SIZE);
{
  const isVowel = (code: number) => VOWELS.includes(String.fromCharCode(code));
  for (let a = 0; a < SIZE; a++) {
    dropCost[a] = DROPPED[String.fromCharCode(a)] ?? DROPPED_CONSONANT;
    for (let b = 0; b < SIZE; b++) {
      swapCost[a * SIZE + b] =
        a === b
          ? 0
          : isVowel(a) !== isVowel(b)
            ? VOWEL_FOR_CONSONANT
            : isVowel(a)
              ? DIFFERENT_VOWEL
              : DIFFERENT_CONSONANT;
    }
  }
  for (const [pair, cost] of ALIKE) {
    const [a, b] = [pair.charCodeAt(0), pair.charCodeAt(1)];
    swapCost[a * SIZE + b] = cost;
    swapCost[b * SIZE + a] = cost;
  }
}

let previous = new Float32Array(64);
let current = new Float32Array(64);

/**
 * How far apart two sounds are; 0 is the same. With `asPrefix`, how far
 * `typed` is from the beginning of `word`, for a word still being typed.
 * Gives up, returning Infinity, once it is certain to exceed `limit`.
 */
export function soundDistance(typed: string, word: string, limit: number, asPrefix = false): number {
  const n = word.length;
  if (n + 1 > previous.length) {
    previous = new Float32Array(n + 33);
    current = new Float32Array(n + 33);
  }
  previous[0] = 0;
  for (let j = 1; j <= n; j++) previous[j] = previous[j - 1] + dropCost[word.charCodeAt(j - 1)];

  for (let i = 1; i <= typed.length; i++) {
    const a = typed.charCodeAt(i - 1);
    current[0] = previous[0] + dropCost[a];
    let least = current[0];
    for (let j = 1; j <= n; j++) {
      const b = word.charCodeAt(j - 1);
      const cost = Math.min(
        previous[j - 1] + swapCost[a * SIZE + b],
        previous[j] + dropCost[a],
        current[j - 1] + dropCost[b]
      );
      current[j] = cost;
      if (cost < least) least = cost;
    }
    if (least > limit) return Infinity;
    [previous, current] = [current, previous];
  }

  if (!asPrefix) return previous[n];
  let best = Infinity;
  for (let j = 0; j <= n; j++) if (previous[j] < best) best = previous[j];
  return best;
}
