"use client";

import { useRef } from "react";
import type { Researcher } from "@/lib/search";
import { numberResearchers } from "@/lib/researcherNumbers";
import FilterFab from "./FilterFab";
import { CloseIcon } from "./icons";
import { useLanguage } from "./LanguageProvider";

// The researcher filter: the button that opens it, the floating copy of
// that button for when the page is scrolled, and the dialog itself. Shared
// by the search and the Hukamnama.
export default function ResearcherFilter({
  researchers,
  selectedIds,
  onChange,
  floating,
  compact = false,
}: {
  researchers: Researcher[];
  selectedIds: Set<number>;
  onChange: (next: Set<number>) => void;
  /** Only worth floating once there are verses to filter. */
  floating: boolean;
  /** A short button to sit in a row with others. */
  compact?: boolean;
}) {
  const { t, n } = useLanguage();
  // A native dialog: the browser moves focus into it, keeps it there, closes
  // it on Escape and hands focus back to whichever button opened it.
  const dialogRef = useRef<HTMLDialogElement>(null);
  const open = () => dialogRef.current?.showModal();
  const close = () => dialogRef.current?.close();

  const numbers = numberResearchers(researchers);
  const groups = [
    { label: t.filters.punjabi, members: researchers.filter((r) => r.language === "pa") },
    { label: t.filters.english, members: researchers.filter((r) => r.language === "en") },
  ];

  function setMany(members: Researcher[], selected: boolean) {
    const next = new Set(selectedIds);
    for (const { id } of members) {
      if (selected) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  }

  return (
    <>
      <button
        type="button"
        className={compact ? "reading-tool" : "filters-trigger"}
        aria-haspopup="dialog"
        onClick={open}
      >
        {compact ? t.filters.researchers : t.filters.trigger}{" "}
        <span className={selectedIds.size === 0 ? "filter-count filter-count-zero" : "filter-count"}>
          {compact
            ? `${n(selectedIds.size)}/${n(researchers.length)}`
            : t.filters.selectedCount(selectedIds.size, researchers.length)}
        </span>
      </button>

      {floating && (
        <FilterFab
          selectedCount={selectedIds.size}
          totalCount={researchers.length}
          onClick={open}
        />
      )}

      <dialog
        ref={dialogRef}
        className="modal-dialog"
        aria-labelledby="researcher-filter-title"
        // The dialog's own padding lives on its content, so a click that
        // lands on the dialog element itself can only be on the backdrop.
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <div className="modal-content">
          <div className="modal-header">
            <h2 id="researcher-filter-title">{t.filters.trigger}</h2>
            <button
              type="button"
              className="modal-close"
              onClick={close}
              aria-label={t.filters.close}
            >
              <CloseIcon />
            </button>
          </div>

          <div className="filter-toolbar">
            <button
              type="button"
              className="filter-toolbar-action"
              onClick={() => setMany(researchers, true)}
            >
              {t.filters.selectAll}
            </button>
            <button
              type="button"
              className="filter-toolbar-action"
              onClick={() => setMany(researchers, false)}
            >
              {t.filters.clearAll}
            </button>
          </div>

          <div role="status">
            {selectedIds.size === 0 && <p className="filter-warning">{t.filters.noneWarning}</p>}
          </div>

          <div className="filter-groups">
            {groups.map((group) => (
              <fieldset key={group.label}>
                <legend>{group.label}</legend>
                <div className="filter-group-actions">
                  <button
                    type="button"
                    onClick={() => setMany(group.members, true)}
                    aria-label={`${group.label}: ${t.filters.all}`}
                  >
                    {t.filters.all}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMany(group.members, false)}
                    aria-label={`${group.label}: ${t.filters.none}`}
                  >
                    {t.filters.none}
                  </button>
                </div>
                {group.members.map((r) => (
                  <label key={r.id} className="researcher-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(r.id)}
                      onChange={(e) => setMany([r], e.target.checked)}
                    />
                    <span lang={r.language}>
                      {n(numbers.get(r.id) ?? "")}. {r.displayName}
                    </span>
                  </label>
                ))}
              </fieldset>
            ))}
          </div>

          <div className="modal-footer">
            <button type="button" className="modal-done" onClick={close}>
              {t.filters.done}
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}
