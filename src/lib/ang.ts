export const FIRST_ANG = 1;
export const LAST_ANG = 1430;

/** Reads an Ang number in either set of numerals; null if there is no such Ang. */
export function parseAng(text: string): number | null {
  const western = text.trim().replace(/[\u0a66-\u0a6f]/g, (d) => String(d.charCodeAt(0) - 0x0a66));
  if (!/^\d{1,4}$/.test(western)) return null;
  const ang = Number(western);
  return ang >= FIRST_ANG && ang <= LAST_ANG ? ang : null;
}
