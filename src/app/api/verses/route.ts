import { NextRequest, NextResponse } from "next/server";
import { MAX_MOVED } from "@/lib/savedLink";
import { getVerseTexts } from "@/lib/search";

/** The text of verses given by page and number, for a list moved by link. */
export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const asked: unknown = body?.verses;
  if (!Array.isArray(asked) || asked.length > MAX_MOVED) {
    return NextResponse.json({ error: "Expected a list of verses." }, { status: 400 });
  }
  const places = asked.filter(
    (v): v is { page: number; verse: number } =>
      Number.isInteger(v?.page) && Number.isInteger(v?.verse)
  );
  return NextResponse.json({ verses: getVerseTexts(places) });
}
