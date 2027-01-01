type Verse = { page: number; verse: number; phrase: string };

/** Where a verse can be read in place, as a path on this site. */
export function versePath({ page, verse }: Verse): string {
  return `/read/${page}#verse-${verse}`;
}

/** Where a shabad can be read whole, at one of its verses. */
export function shabadPath(shabad: number, { page, verse }: Pick<Verse, "page" | "verse">): string {
  return `/shabad/${shabad}#verse-${page}-${verse}`;
}

/** A verse as it would be quoted: text, translation if any, and source. */
export function cite(verse: Verse, translation?: { text: string; displayName: string }): string {
  const source = `Guru Granth Sahib, Page ${verse.page}, Verse ${verse.verse}`;
  const lines = [verse.phrase];
  if (translation) lines.push(`“${translation.text.trim()}”`, `— ${translation.displayName}. ${source}`);
  else lines.push(`— ${source}`);
  return lines.join("\n");
}
