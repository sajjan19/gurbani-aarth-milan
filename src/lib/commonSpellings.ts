// Everyday roman spellings whose Gurmukhi form the nearest-word guess gets
// wrong, usually because a short word is only one vowel sign away from some
// far more frequent one: "satnam" landed on ਸੰਤਨ, "maya" on ਮਨ, "sach" on ਸੋ.
// These win outright over the guess.
//
// Every target is spelled as it appears in the Guru Granth Sahib text, and
// without a final vowel sign where several forms are common, because the
// search matches the start of a word: ਸਚ finds ਸਚ, ਸਚੁ, ਸਚਾ and ਸਚੇ.
const SPELLINGS: Record<string, string[]> = {
  ਵਾਹਿਗੁਰੂ: ["waheguru", "vaheguru", "waheguroo", "wahiguru", "vahiguru"],
  ਸਾਵਣ: ["sawan", "savan"],
  ਅਪਾਰ: ["apar", "apaar"],
  ਭਾਈ: ["bhai", "bhaee"],
  ਖਾਲਸੇ: ["khalsa", "khaalsa"],
  ਸਤਿਨਾਮੁ: ["satnam", "satnaam", "satinam", "satinaam"],
  ਸਤਿ: ["sat", "sati"],
  ਸ੍ਰੀ: ["sri", "shri"],
  ਅਕਾਲ: ["akal", "akaal"],
  ਮਾਇਆ: ["maya", "maaya", "maia", "maaia"],
  ਨਿਰਭਉ: ["nirbhau", "nirbhao"],
  ਨਿਰਵੈਰੁ: ["nirvair", "nirvairu"],
  ਮੂਰਤਿ: ["murat", "moorat", "murati"],
  ਅਜੂਨੀ: ["ajuni", "ajooni"],
  ਸੈਭੰ: ["saibhang", "saibhan", "sebhang"],
  ਪੁਰਖੁ: ["purakh"],
  ਕਰਤਾ: ["karta", "kartaa"],
  ਜਪੁ: ["japji", "japuji"],
  ਜਪ: ["jap"],
  ਸਚ: ["sach"],
  ਸਚਾ: ["sacha", "sachaa"],
  ਸਚੇ: ["sache"],
  ਸੇਵਾ: ["seva", "sewa", "sevaa", "sewaa"],
  ਦਇਆ: ["daya", "dya", "daia", "dayaa"],
  ਅਹੰਕਾਰ: ["hankar", "hankaar", "ahankar", "ahankaar"],
  ਫਰੀਦਾ: ["farid", "fareed", "farida", "fareeda"],
  ਅੰਗਦ: ["angad"],
  ਬਾਣੀ: ["bani", "baani", "banee"],
  ਗੁਰਬਾਣੀ: ["gurbani", "gurbaani"],
  ਆਤਮ: ["atma", "aatma", "atam"],
  ਪਿਆਰ: ["pyar", "pyaar", "piar", "piaar"],
  ਭਉ: ["bhau", "bhao"],
  ਭਾਣਾ: ["bhana", "bhaana"],
  ਖੁਦਾਇ: ["khuda", "khudaa"],
  ਠਾਕੁਰ: ["thakur", "thaakur"],
  ਪਿਤਾ: ["pita", "pitaa"],
  ਮਾਤਾ: ["mata", "maata"],
  ਬੈਰਾਗ: ["vairag", "vairaag", "bairag", "bairaag"],
  ਧਿਆਨ: ["dhyan", "dhyaan", "dhian", "dhiaan"],
  ਗਿਆਨ: ["gian", "giaan", "gyan", "gyaan"],
  ਚਰਨ: ["charan"],
  ਜੀਵਨ: ["jeevan", "jivan"],
  ਸੋਹਾਗਣਿ: ["suhagan", "sohagan"],
};

const BY_ROMAN = new Map(
  Object.entries(SPELLINGS).flatMap(([gurmukhi, romans]) =>
    romans.map((roman) => [roman, gurmukhi] as const)
  )
);

export function commonSpelling(roman: string): string | null {
  return BY_ROMAN.get(roman.toLowerCase()) ?? null;
}

/** The Gurmukhi for every listed spelling that begins this way. */
export function commonSpellingsStarting(roman: string): string[] {
  const typed = roman.toLowerCase();
  return [...new Set([...BY_ROMAN].filter(([r]) => r.startsWith(typed)).map(([, gurmukhi]) => gurmukhi))];
}
