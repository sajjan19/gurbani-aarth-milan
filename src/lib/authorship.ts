// Who composed each shabad, and the raag or composition it belongs to.
//
// The keys are what data/shabads.json, the database and the address bar use,
// so changing one means changing all three. Which shabad is whose is in
// data/shabads.json; see data/shabads-source.md for where that came from.

type Named = { key: string; en: string; pa: string };
export type Author = Named & { group: "gurus" | "bhagats" | "others" | "bhatts" };
export type Raag = Named & { group: "raags" | "compositions" };

export const AUTHORS: Author[] = [
  { key: "guru-nanak", en: "Guru Nanak Dev Ji", pa: "ਗੁਰੂ ਨਾਨਕ ਦੇਵ ਜੀ", group: "gurus" },
  { key: "guru-angad", en: "Guru Angad Dev Ji", pa: "ਗੁਰੂ ਅੰਗਦ ਦੇਵ ਜੀ", group: "gurus" },
  { key: "guru-amar-das", en: "Guru Amar Das Ji", pa: "ਗੁਰੂ ਅਮਰ ਦਾਸ ਜੀ", group: "gurus" },
  { key: "guru-ram-das", en: "Guru Ram Das Ji", pa: "ਗੁਰੂ ਰਾਮ ਦਾਸ ਜੀ", group: "gurus" },
  { key: "guru-arjan", en: "Guru Arjan Dev Ji", pa: "ਗੁਰੂ ਅਰਜਨ ਦੇਵ ਜੀ", group: "gurus" },
  { key: "guru-tegh-bahadur", en: "Guru Tegh Bahadur Ji", pa: "ਗੁਰੂ ਤੇਗ਼ ਬਹਾਦਰ ਜੀ", group: "gurus" },
  { key: "bhagat-kabir", en: "Bhagat Kabir Ji", pa: "ਭਗਤ ਕਬੀਰ ਜੀ", group: "bhagats" },
  { key: "bhagat-namdev", en: "Bhagat Namdev Ji", pa: "ਭਗਤ ਨਾਮਦੇਵ ਜੀ", group: "bhagats" },
  { key: "bhagat-ravidas", en: "Bhagat Ravidas Ji", pa: "ਭਗਤ ਰਵਿਦਾਸ ਜੀ", group: "bhagats" },
  { key: "sheikh-farid", en: "Baba Farid Ji", pa: "ਬਾਬਾ ਫਰੀਦ ਜੀ", group: "bhagats" },
  { key: "bhagat-beni", en: "Bhagat Beni Ji", pa: "ਭਗਤ ਬੇਣੀ ਜੀ", group: "bhagats" },
  { key: "bhagat-trilochan", en: "Bhagat Trilochan Ji", pa: "ਭਗਤ ਤ੍ਰਿਲੋਚਨ ਜੀ", group: "bhagats" },
  { key: "bhagat-dhanna", en: "Bhagat Dhanna Ji", pa: "ਭਗਤ ਧੰਨਾ ਜੀ", group: "bhagats" },
  { key: "bhagat-jaidev", en: "Bhagat Jaidev Ji", pa: "ਭਗਤ ਜੈਦੇਵ ਜੀ", group: "bhagats" },
  { key: "bhagat-bhikhan", en: "Bhagat Bhikhan Ji", pa: "ਭਗਤ ਭੀਖਨ ਜੀ", group: "bhagats" },
  { key: "bhagat-ramanand", en: "Bhagat Ramanand Ji", pa: "ਭਗਤ ਰਾਮਾਨੰਦ ਜੀ", group: "bhagats" },
  { key: "bhagat-sadhna", en: "Bhagat Sadhna Ji", pa: "ਭਗਤ ਸਧਨਾ ਜੀ", group: "bhagats" },
  { key: "bhagat-sain", en: "Bhagat Sain Ji", pa: "ਭਗਤ ਸੈਣ ਜੀ", group: "bhagats" },
  { key: "bhagat-parmanand", en: "Bhagat Parmanand Ji", pa: "ਭਗਤ ਪਰਮਾਨੰਦ ਜੀ", group: "bhagats" },
  { key: "bhagat-pipa", en: "Bhagat Pipa Ji", pa: "ਭਗਤ ਪੀਪਾ ਜੀ", group: "bhagats" },
  { key: "bhagat-surdas", en: "Bhagat Surdas Ji", pa: "ਭਗਤ ਸੂਰਦਾਸ ਜੀ", group: "bhagats" },
  { key: "baba-sundar", en: "Baba Sundar Ji", pa: "ਬਾਬਾ ਸੁੰਦਰ ਜੀ", group: "others" },
  { key: "satta-balwand", en: "Satta and Balwand", pa: "ਸੱਤਾ ਤੇ ਬਲਵੰਡ", group: "others" },
  { key: "bhatt-kalsahar", en: "Bhatt Kalsahar", pa: "ਭੱਟ ਕਲਸਹਾਰ", group: "bhatts" },
  { key: "bhatt-nalh", en: "Bhatt Nalh", pa: "ਭੱਟ ਨਲ੍ਹ", group: "bhatts" },
  { key: "bhatt-gayand", en: "Bhatt Gayand", pa: "ਭੱਟ ਗਯੰਦ", group: "bhatts" },
  { key: "bhatt-mathura", en: "Bhatt Mathura", pa: "ਭੱਟ ਮਥੁਰਾ", group: "bhatts" },
  { key: "bhatt-kirat", en: "Bhatt Kirat", pa: "ਭੱਟ ਕੀਰਤ", group: "bhatts" },
  { key: "bhatt-jalap", en: "Bhatt Jalap", pa: "ਭੱਟ ਜਾਲਪ", group: "bhatts" },
  { key: "bhatt-balh", en: "Bhatt Balh", pa: "ਭੱਟ ਬਲ੍ਹ", group: "bhatts" },
  { key: "bhatt-bhikha", en: "Bhatt Bhikha", pa: "ਭੱਟ ਭਿਖਾ", group: "bhatts" },
  { key: "bhatt-salh", en: "Bhatt Salh", pa: "ਭੱਟ ਸਲ੍ਹ", group: "bhatts" },
  { key: "bhatt-harbans", en: "Bhatt Harbans", pa: "ਭੱਟ ਹਰਿਬੰਸ", group: "bhatts" },
  { key: "bhatt-bhalh", en: "Bhatt Bhalh", pa: "ਭੱਟ ਭਲ੍ਹ", group: "bhatts" },
];

// In the order they come in the text. The names are those in TODO.md (with Salok
// Mahala 9 added), still to be confirmed by the institute.
export const RAAGS: Raag[] = [
  { key: "siree", en: "Siree Raag", pa: "ਸਿਰੀਰਾਗੁ", group: "raags" },
  { key: "maajh", en: "Maajh", pa: "ਮਾਝ", group: "raags" },
  { key: "gauree", en: "Gauree", pa: "ਗਉੜੀ", group: "raags" },
  { key: "aasaa", en: "Aasaa", pa: "ਆਸਾ", group: "raags" },
  { key: "goojaree", en: "Goojaree", pa: "ਗੂਜਰੀ", group: "raags" },
  { key: "devgandhaaree", en: "Devgandhaaree", pa: "ਦੇਵਗੰਧਾਰੀ", group: "raags" },
  { key: "bihaagraa", en: "Bihaagraa", pa: "ਬਿਹਾਗੜਾ", group: "raags" },
  { key: "vadhans", en: "Vadhans", pa: "ਵਡਹੰਸੁ", group: "raags" },
  { key: "sorath", en: "Sorath", pa: "ਸੋਰਠਿ", group: "raags" },
  { key: "dhanaasaree", en: "Dhanaasaree", pa: "ਧਨਾਸਰੀ", group: "raags" },
  { key: "jaitsree", en: "Jaitsree", pa: "ਜੈਤਸਰੀ", group: "raags" },
  { key: "todee", en: "Todee", pa: "ਟੋਡੀ", group: "raags" },
  { key: "bairaaree", en: "Bairaaree", pa: "ਬੈਰਾੜੀ", group: "raags" },
  { key: "tilang", en: "Tilang", pa: "ਤਿਲੰਗ", group: "raags" },
  { key: "soohee", en: "Soohee", pa: "ਸੂਹੀ", group: "raags" },
  { key: "bilaaval", en: "Bilaaval", pa: "ਬਿਲਾਵਲੁ", group: "raags" },
  { key: "gond", en: "Gond", pa: "ਗੋਂਡ", group: "raags" },
  { key: "raamkalee", en: "Raamkalee", pa: "ਰਾਮਕਲੀ", group: "raags" },
  { key: "nat-naaraain", en: "Nat Naaraain", pa: "ਨਟ ਨਾਰਾਇਨ", group: "raags" },
  { key: "maalee-gauraa", en: "Maalee Gauraa", pa: "ਮਾਲੀ ਗਉੜਾ", group: "raags" },
  { key: "maaroo", en: "Maaroo", pa: "ਮਾਰੂ", group: "raags" },
  { key: "tukhaaree", en: "Tukhaaree", pa: "ਤੁਖਾਰੀ", group: "raags" },
  { key: "kedaaraa", en: "Kedaaraa", pa: "ਕੇਦਾਰਾ", group: "raags" },
  { key: "bhairau", en: "Bhairau", pa: "ਭੈਰਉ", group: "raags" },
  { key: "basant", en: "Basant", pa: "ਬਸੰਤੁ", group: "raags" },
  { key: "saarag", en: "Saarag", pa: "ਸਾਰਗ", group: "raags" },
  { key: "malaar", en: "Malaar", pa: "ਮਲਾਰ", group: "raags" },
  { key: "kaanraa", en: "Kaanraa", pa: "ਕਾਨੜਾ", group: "raags" },
  { key: "kaliaan", en: "Kaliaan", pa: "ਕਲਿਆਨ", group: "raags" },
  { key: "prabhaatee", en: "Prabhaatee", pa: "ਪ੍ਰਭਾਤੀ", group: "raags" },
  { key: "jaijaavantee", en: "Jaijaavantee", pa: "ਜੈਜਾਵੰਤੀ", group: "raags" },
  { key: "jap", en: "Jap", pa: "ਜਪੁ", group: "compositions" },
  { key: "so-dar", en: "So Dar", pa: "ਸੋ ਦਰੁ", group: "compositions" },
  { key: "so-purakh", en: "So Purakh", pa: "ਸੋ ਪੁਰਖੁ", group: "compositions" },
  { key: "sohila", en: "Sohila", pa: "ਸੋਹਿਲਾ", group: "compositions" },
  { key: "salok-sahaskritee", en: "Salok Sahaskritee", pa: "ਸਲੋਕ ਸਹਸਕ੍ਰਿਤੀ", group: "compositions" },
  { key: "gaathaa", en: "Gaathaa", pa: "ਗਾਥਾ", group: "compositions" },
  { key: "phunhe", en: "Phunhe", pa: "ਫੁਨਹੇ", group: "compositions" },
  { key: "chaubole", en: "Chaubole", pa: "ਚਉਬੋਲੇ", group: "compositions" },
  { key: "salok-kabeer", en: "Salok Kabeer", pa: "ਸਲੋਕ ਭਗਤ ਕਬੀਰ ਜੀਉ ਕੇ", group: "compositions" },
  { key: "salok-fareed", en: "Salok Fareed", pa: "ਸਲੋਕ ਸੇਖ ਫਰੀਦ ਕੇ", group: "compositions" },
  { key: "savaiye", en: "Savaiye", pa: "ਸਵਈਏ", group: "compositions" },
  { key: "salok-vaaraan-te-vadheek", en: "Salok Vaaraan Te Vadheek", pa: "ਸਲੋਕ ਵਾਰਾਂ ਤੇ ਵਧੀਕ", group: "compositions" },
  { key: "salok-mahala-9", en: "Salok Mahala 9", pa: "ਸਲੋਕ ਮਹਲਾ ੯", group: "compositions" },
  { key: "mundaavanee", en: "Mundaavanee", pa: "ਮੁੰਦਾਵਣੀ", group: "compositions" },
  { key: "raag-maalaa", en: "Raag Maalaa", pa: "ਰਾਗ ਮਾਲਾ", group: "compositions" },
];

export function findAuthor(key: string | null | undefined): Author | null {
  return AUTHORS.find((a) => a.key === key) ?? null;
}

export function findRaag(key: string | null | undefined): Raag | null {
  return RAAGS.find((r) => r.key === key) ?? null;
}

/** Author and raag on one line; only the raag where no author is given. */
export function authorAndRaag(
  { author, raag }: { author: string | null; raag: string | null },
  lang: "en" | "pa"
): string {
  const found = findRaag(raag);
  return [findAuthor(author)?.[lang], found && raagTitle(found, lang)].filter(Boolean).join(" · ");
}

/** The raag's name as it reads on its own, outside a list of raags. */
export function raagTitle(raag: Raag, lang: "en" | "pa"): string {
  if (raag.group !== "raags" || raag.key === "siree") return raag[lang];
  return lang === "pa" ? `ਰਾਗੁ ${raag.pa}` : `Raag ${raag.en}`;
}
