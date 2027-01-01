import { NextRequest, NextResponse } from "next/server";
import { joinStandingVowels } from "@/lib/standingVowels";
import { suggestEnglish, suggestPhrases, suggestVerses } from "@/lib/suggestions";

// Longer than anyone types by hand, and matching gets slower with length.
const MAX_LENGTH = 80;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("mode");
  const q = joinStandingVowels(searchParams.get("q")?.trim() ?? "");

  const suggestions =
    !q || q.length > MAX_LENGTH
      ? []
      : mode === "phrase"
        ? suggestPhrases(q)
        : mode === "translation"
          ? suggestEnglish(q)
          : mode === "initials"
            ? suggestVerses(q)
            : [];

  return NextResponse.json(
    { suggestions },
    // The same letters always give the same answer until the next deploy,
    // so the network can answer most keystrokes without the function.
    { headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } }
  );
}
