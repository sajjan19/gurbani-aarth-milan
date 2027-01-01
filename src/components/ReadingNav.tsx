"use client";

import Link from "next/link";
import { useLanguage } from "./LanguageProvider";
import { useReadingPlace } from "./useReadingPlace";

/** Reading a page at a time or a shabad at a time. */
export function ReadBy({ by, page, shabad }: { by: "page" | "shabad"; page: number; shabad: number }) {
  const { t } = useLanguage();
  return (
    <nav className="view-choice read-by" aria-label={t.read.by}>
      <Link
        href={`/read/${page}`}
        className={by === "page" ? "active" : undefined}
        aria-current={by === "page" ? "true" : undefined}
      >
        {t.read.byPage}
      </Link>
      <Link
        href={`/shabad/${shabad}`}
        className={by === "shabad" ? "active" : undefined}
        aria-current={by === "shabad" ? "true" : undefined}
        prefetch={false}
      >
        {t.read.byShabad}
      </Link>
    </nav>
  );
}

/** Previous and next, either side of where you are. */
export function Pager({
  label,
  previous,
  next,
  children,
}: {
  label: string;
  /** With no address there is nothing that way. */
  previous: { href: string | null; label: string };
  next: { href: string | null; label: string };
  children: React.ReactNode;
}) {
  // At either end the button stays, greyed, so the other keeps its place.
  const turn = (href: string | null, text: string, className: string) =>
    href ? (
      <Link href={href} className={`read-button ${className}`}>
        {text}
      </Link>
    ) : (
      <span className={`read-button ${className} unavailable`} aria-hidden="true">
        {text}
      </span>
    );
  return (
    <nav className="pager" aria-label={label}>
      {turn(previous.href, `← ${previous.label}`, "previous")}
      <div className="pager-place">{children}</div>
      {turn(next.href, `${next.label} →`, "primary")}
    </nav>
  );
}

/** Back to where reading was left off, whichever way that was. */
export function ContinueReading() {
  const { t, n } = useLanguage();
  const place = useReadingPlace();
  if (!place) return null;
  return (
    <Link
      href={place.shabad ? `/shabad/${place.shabad}` : `/read/${place.ang}`}
      className="read-button"
      prefetch={false}
    >
      {place.shabad ? t.read.continueShabad(n(place.ang)) : t.read.continueFrom(n(place.ang))}
    </Link>
  );
}
