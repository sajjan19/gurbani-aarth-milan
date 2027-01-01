import type { Metadata } from "next";
import { getResearchers, matchVersesInOrder, type VerseResult } from "@/lib/search";
import HukamnamaResults from "./HukamnamaResults";

export const metadata: Metadata = {
  title: "Hukamnama | Gurbani Arth Milaan",
};

// Rendered fresh on every request rather than cached. A timed revalidate
// is the usual choice, but it serves stale-while-revalidate: the first
// visitor after the cache expires still gets the *previous* page while the
// new one regenerates behind them. For a once-a-day reading that means the
// first person each morning reliably sees yesterday's Hukamnama, which is
// exactly the thing this page must never do. The upstream call is one
// small JSON fetch and the verse matching is local, so paying it per
// request is the right trade for always showing today's reading.
export const dynamic = "force-dynamic";

type BaniDbResponse = {
  /** False when the source is serving an older reading than today's. */
  isLatest: boolean;
  date: { gregorian: { month: number; date: number; year: number } };
  shabads: {
    shabadInfo: {
      pageNo: number;
      raag?: { unicode: string | null };
      writer?: { english: string | null };
    };
    verses: {
      verse: { unicode: string };
      pageNo: number;
      lineNo: number | null;
    }[];
  }[];
};

// BaniDB (https://api.banidb.com), the Gurbani database behind
// SikhiToTheMax, maintained by the Khalis Foundation. Used only to identify
// which verses make up today's reading -- its own translations aren't used.
// Each line is looked up in our own phrase/translations tables instead; see
// matchVersesInOrder.
//
// Replaced GurbaniNow, which stopped publishing: its /today endpoint began
// returning HTTP 500 while a stale copy stayed in its CDN, so the page went
// on showing a days-old reading as though it were current. BaniDB also
// gives a line number per verse, which removes the guesswork described in
// matchVersesInOrder, and its text matches ours exactly rather than
// approximately.
async function getHukamnama(): Promise<BaniDbResponse | null> {
  try {
    const res = await fetch("https://api.banidb.com/v2/hukamnamas/today", {
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data: BaniDbResponse = await res.json();
    if (!data?.shabads?.length) return null;
    return data;
  } catch {
    return null;
  }
}

// The source gives only a date, so the weekday is worked out here rather
// than asked for. Noon avoids any chance of a timezone shift moving the
// date across midnight.
function weekdayIndex(year: number, month: number, day: number): number {
  return new Date(Date.UTC(year, month - 1, day, 12)).getUTCDay();
}

export default async function HukamnamaPage() {
  const data = await getHukamnama();
  const researchers = getResearchers();

  const shabad = data?.shabads[0];
  const pageNo = shabad?.shabadInfo.pageNo ?? 0;

  // Look the reading up on the reported Ang in our own dataset so each verse
  // shown carries all of our researchers' translations -- filtering to the
  // selected ones happens client-side in HukamnamaResults, the same way the
  // homepage does it. A line with no match still gets a placeholder card
  // (synthetic negative id, no translations) so the reading isn't missing a
  // line just because our text diverged from the source's for that one.
  const matched = shabad
    ? matchVersesInOrder(
        shabad.verses.map((v) => ({ phrase: v.verse.unicode, lineNo: v.lineNo })),
        pageNo,
        null
      )
    : [];
  const verses: VerseResult[] =
    shabad?.verses.map((v, i) => {
      return (
        matched[i] ?? {
          id: -(i + 1),
          page: pageNo,
          verse: 0,
          line: v.lineNo,
          phrase: v.verse.unicode,
          shabad: null,
          author: null,
          raag: null,
          translations: [],
        }
      );
    }) ?? [];

  const g = data?.date.gregorian;

  return (
    <HukamnamaResults
      verses={verses}
      researchers={researchers}
      loaded={data !== null}
      // Passed as parts rather than a formatted string, so the weekday and
      // month can be named in whichever language the reader has chosen.
      weekday={g ? weekdayIndex(g.year, g.month, g.date) : 0}
      month={g?.month ?? 0}
      day={g?.date ?? 0}
      year={g?.year ?? 0}
      isLatest={data?.isLatest ?? true}
      pageNo={pageNo}
      writer={shabad?.shabadInfo.writer?.english ?? ""}
      raag={shabad?.shabadInfo.raag?.unicode ?? ""}
    />
  );
}
