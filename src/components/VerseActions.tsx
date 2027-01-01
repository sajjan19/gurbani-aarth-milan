"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cite, shabadPath, versePath } from "@/lib/citation";
import CopyButton, { useBriefStatus } from "./CopyButton";
import { BookmarkIcon } from "./icons";
import { useLanguage } from "./LanguageProvider";
import { toggleSaved, useSavedVerses } from "./useSavedVerses";

/** Save, copy, share, compare and read in place, for one verse. */
export default function VerseActions({
  verse,
  comparing,
  onCompare,
}: {
  verse: { page: number; verse: number; phrase: string; shabad: number | null };
  comparing: boolean;
  onCompare: () => void;
}) {
  const { t, n } = useLanguage();
  const pathname = usePathname();
  const saved = useSavedVerses().some((v) => v.page === verse.page && v.verse === verse.verse);
  const [shareStatus, showShareStatus] = useBriefStatus();

  async function share() {
    const url = location.origin + versePath(verse);
    if (navigator.share) {
      try {
        await navigator.share({ text: cite(verse), url });
      } catch {
        // Closing the share sheet lands here too, and needs no comment.
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showShareStatus(t.verse.linkCopied);
    } catch {
      showShareStatus(t.verse.copyFailed);
    }
  }

  return (
    <div className="verse-actions">
      <button
        type="button"
        className={saved ? "verse-action saved" : "verse-action"}
        aria-pressed={saved}
        onClick={() => toggleSaved(verse)}
      >
        <BookmarkIcon filled={saved} />
        {saved ? t.verse.saved : t.verse.save}
      </button>
      <CopyButton label={t.verse.copy} text={() => `${cite(verse)}\n${location.origin}${versePath(verse)}`} />
      <button type="button" className="verse-action" onClick={share}>
        <span aria-live="polite">{shareStatus ?? t.verse.share}</span>
      </button>
      <button type="button" className="verse-action" onClick={onCompare}>
        {comparing ? t.compare.showAll : t.compare.compare}
      </button>
      {verse.shabad !== null && !pathname.startsWith("/shabad/") && (
        <Link href={shabadPath(verse.shabad, verse)} className="verse-action" prefetch={false}>
          {t.shabad.whole}
        </Link>
      )}
      {!pathname.startsWith("/read/") && (
        <Link href={versePath(verse)} className="verse-action" prefetch={false}>
          {t.read.readAng(n(verse.page))}
        </Link>
      )}
    </div>
  );
}
