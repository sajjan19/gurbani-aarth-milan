"use client";

import { useState, useSyncExternalStore } from "react";
import CopyButton from "@/components/CopyButton";
import { useLanguage } from "@/components/LanguageProvider";
import { addSaved, type SavedVerse } from "@/components/useSavedVerses";
import { focusOnMount } from "@/lib/focusOnMount";
import { MAX_MOVED, parseSavedLink, savedLinkPath } from "@/lib/savedLink";

const neverChanges = () => () => {};

/** The link that carries the saved list to another device. */
export function MoveLink({ verses }: { verses: SavedVerse[] }) {
  const { t, n } = useLanguage();
  const canShare = useSyncExternalStore(neverChanges, () => "share" in navigator, () => false);
  // Only ever shown after a press, so there is a browser to ask.
  const link = `${location.origin}${savedLinkPath(verses.slice(0, MAX_MOVED))}`;

  return (
    <section className="move-box" id="move-link" aria-labelledby="move-title">
      <h2 id="move-title" ref={focusOnMount} tabIndex={-1}>
        {t.saved.move}
      </h2>
      <p>{t.saved.moveHow}</p>
      <input
        className="move-link"
        readOnly
        value={link}
        aria-label={t.saved.moveLink}
        onFocus={(e) => e.target.select()}
      />
      <div className="move-actions">
        <CopyButton className="pill-button filled" label={t.saved.copyLink} text={() => link} />
        {canShare && (
          <button
            type="button"
            className="pill-button"
            // Closing the share sheet without choosing is not an error.
            onClick={() => navigator.share({ title: t.saved.title, url: link }).catch(() => {})}
          >
            {t.verse.share}
          </button>
        )}
      </div>
      <p className="move-note">{t.saved.moveNote}</p>
      {verses.length > MAX_MOVED && (
        <p className="move-note">{t.saved.moveLimit(n(MAX_MOVED))}</p>
      )}
    </section>
  );
}

function onHashChange(listener: () => void) {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
}

/** Offers to add the verses in a link opened from another device. */
export function ArrivingVerses() {
  const { t, n } = useLanguage();
  const hash = useSyncExternalStore(onHashChange, () => location.hash, () => "");
  const [result, setResult] = useState<string | null>(null);
  const [state, setState] = useState<"waiting" | "adding" | "failed">("waiting");

  if (!hash.startsWith("#v=")) {
    return result ? (
      <p className="move-result" ref={focusOnMount} tabIndex={-1}>
        {result}
      </p>
    ) : null;
  }

  const places = parseSavedLink(hash);

  // Taken out of the address, so a refresh doesn't ask again.
  function finish(message: string | null) {
    window.history.replaceState(null, "", location.pathname);
    setState("waiting");
    setResult(message);
  }

  async function add() {
    setState("adding");
    try {
      const response = await fetch("/api/verses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verses: places }),
      });
      if (!response.ok) throw new Error();
      const { verses }: { verses: SavedVerse[] } = await response.json();
      const added = addSaved(verses);
      finish(added > 0 ? t.saved.added(added, n(added)) : t.saved.alreadyHere);
    } catch {
      setState("failed");
    }
  }

  return (
    <section className="move-box" aria-labelledby="arriving-title">
      <h2 id="arriving-title">
        {places.length > 0 ? t.saved.arriving(places.length, n(places.length)) : t.saved.badLink}
      </h2>
      <p>{places.length > 0 ? t.saved.arrivingHow : t.saved.badLinkHow}</p>
      <div className="move-actions">
        {places.length > 0 && (
          <button
            type="button"
            className="pill-button filled"
            disabled={state === "adding"}
            onClick={add}
          >
            {state === "adding" ? t.saved.adding : t.saved.add}
          </button>
        )}
        <button
          type="button"
          className="pill-button"
          disabled={state === "adding"}
          onClick={() => finish(null)}
        >
          {t.saved.notNow}
        </button>
      </div>
      <p role="alert" className="move-error">
        {state === "failed" && t.saved.addFailed}
      </p>
    </section>
  );
}
