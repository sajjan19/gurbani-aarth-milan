import { NextRequest, NextResponse } from "next/server";
import { findAuthor, findRaag } from "@/lib/authorship";
import { joinStandingVowels } from "@/lib/standingVowels";
import { suggestGurmukhi } from "@/lib/gurmukhiSuggest";
import { respellEnglish, suggestPhrases } from "@/lib/suggestions";
import {
  searchByInitials,
  searchByPage,
  searchByPhrase,
  searchByShabad,
  searchByTranslation,
} from "@/lib/search";
import { transliterateLetters } from "@/lib/transliterate";

// The Gurmukhi keyboard offers Gurmukhi numerals and the Punjabi interface
// writes Ang numbers with them, so a page search can legitimately arrive as
// "\u0a6d\u0a69\u0a6d" rather than "737". Folded back to ASCII before parsing.
function foldGurmukhiDigits(text: string): string {
  return text.replace(/[\u0a66-\u0a6f]/g, (d) =>
    String(d.charCodeAt(0) - 0x0a66)
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode");
  const q = joinStandingVowels(searchParams.get("q")?.trim() ?? "");
  // Distinguish "param not sent" (null = no filter, show every researcher)
  // from "param sent but empty" (= filter to zero researchers).
  const researchersParam = searchParams.get("researchers");
  const researcherIds =
    researchersParam === null
      ? null
      : researchersParam
          .split(",")
          .map((s) => parseInt(s, 10))
          .filter((n) => Number.isFinite(n));

  const offset = Math.max(0, parseInt(searchParams.get("offset") ?? "", 10) || 0);

  // One the site doesn't have is ignored rather than finding nothing.
  const where = {
    author: findAuthor(searchParams.get("author"))?.key ?? null,
    raag: findRaag(searchParams.get("raag"))?.key ?? null,
  };
  // Nothing found may only mean nothing by this author, or in this raag, so
  // then there is no call to doubt the words or their spelling.
  const narrowed = where.author !== null || where.raag !== null;

  if (!q) {
    return NextResponse.json({ results: [], total: 0 });
  }

  switch (mode) {
    case "phrase": {
      // If the query was typed in roman letters, guess what Gurmukhi it
      // means by snapping each word to the closest real word in the text
      // (e.g. "satnam" -> "ਸਤਿਨਾਮੁ", how it's actually spelled), rather than
      // trusting a naive letter-by-literal reading. When the guess isn't an
      // exact vocabulary match, search it alongside its next-best
      // alternate(s) too, so an ambiguous query still surfaces the verse
      // the user actually meant even if it wasn't the top guess.
      const suggestion = suggestGurmukhi(q);
      const candidates = suggestion ? [suggestion.primary, ...suggestion.alternates] : [q];
      let found = searchByPhrase(candidates, researcherIds, offset, where);
      // Words that never appear together, such as the greeting Sat Sri
      // Akal, still have something to show: the verses with the rarest of
      // them, which is the one that says most. `searchedFor` lets the page
      // admit that this is what it did.
      let searchedFor: string | null = null;
      const words = candidates[0].split(/\s+/);
      if (found.total === 0 && words.length > 1 && !narrowed) {
        for (const word of words) {
          const alone = searchByPhrase(word, researcherIds, offset);
          if (alone.total > 0 && (searchedFor === null || alone.total < found.total)) {
            found = alone;
            searchedFor = word;
          }
        }
      }
      return NextResponse.json({
        ...found,
        searchedFor,
        didYouMean: found.total > 0 || narrowed ? [] : suggestPhrases(q).slice(0, 3),
        interpretedQuery: suggestion?.primary ?? null,
        exact: suggestion?.exact ?? true,
        alternateQuery: suggestion?.alternates[0] ?? null,
      });
    }
    case "translation": {
      const found = searchByTranslation(q, researcherIds, offset, where);
      // Nothing found is usually a slip in the spelling. Only corrections
      // that do find something are worth offering.
      const didYouMean =
        found.total > 0 || narrowed
          ? []
          : respellEnglish(q)
              .slice(0, 6)
              .filter((other) => searchByTranslation(other, researcherIds).total > 0)
              .slice(0, 3);
      return NextResponse.json({ ...found, didYouMean });
    }
    case "initials": {
      // Each roman letter here is the first letter of its own word (e.g.
      // "ssa" -> ਸ ਸ ਅ), not a syllable to read phonetically, so map each
      // character independently rather than merging vowels into consonants.
      const interpreted = /[A-Za-z]/.test(q) ? transliterateLetters(q) : null;
      const searchQuery = interpreted ?? q;
      return NextResponse.json({
        ...searchByInitials(searchQuery, researcherIds, offset, where),
        interpretedQuery: interpreted !== q ? interpreted : null,
      });
    }
    case "page": {
      const page = parseInt(foldGurmukhiDigits(q), 10);
      if (!Number.isFinite(page) || page < 1) {
        return NextResponse.json({ error: "Page must be a positive number" }, { status: 400 });
      }
      return NextResponse.json(searchByPage(page, researcherIds));
    }
    case "shabad": {
      const shabad = Number(q);
      if (!Number.isInteger(shabad) || shabad < 1) {
        return NextResponse.json({ error: "Shabad must be a positive number" }, { status: 400 });
      }
      return NextResponse.json(searchByShabad(shabad, researcherIds));
    }
    default:
      return NextResponse.json({ error: "mode must be phrase, translation, page, initials, or shabad" }, { status: 400 });
  }
}
