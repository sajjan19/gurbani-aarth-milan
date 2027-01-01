import { FIRST_ANG, LAST_ANG } from "./ang";

/** Where a verse is, without its text. */
export type VersePlace = { page: number; verse: number };

/** More than anyone saves by hand, and still a link that browsers accept. */
export const MAX_MOVED = 1000;

/**
 * The saved list as a link, like `/saved#v=1.5-47.3`. It goes after the `#`
 * because browsers never send that part when they ask for a page, so the list
 * stays out of server logs. Only digits, dots and dashes, so that messaging
 * apps don't cut the link short.
 */
export function savedLinkPath(verses: VersePlace[]): string {
  return `/saved#v=${verses.map((v) => `${v.page}.${v.verse}`).join("-")}`;
}

/** The verses in the `#` part of such a link; anything unreadable is skipped. */
export function parseSavedLink(hash: string): VersePlace[] {
  const list = /^#v=([\d.-]+)$/.exec(hash)?.[1];
  if (!list) return [];
  const places = new Map<string, VersePlace>();
  for (const part of list.split("-")) {
    const match = /^(\d{1,4})\.(\d{1,4})$/.exec(part);
    if (!match) continue;
    const place = { page: Number(match[1]), verse: Number(match[2]) };
    if (place.page < FIRST_ANG || place.page > LAST_ANG) continue;
    places.set(`${place.page}.${place.verse}`, place);
    if (places.size >= MAX_MOVED) break;
  }
  return [...places.values()];
}
