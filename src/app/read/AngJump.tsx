"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { parseAng } from "@/lib/ang";

/** Goes straight to an Ang by number, or to the shabad it opens with. */
export default function AngJump({ byShabad = false }: { byShabad?: boolean }) {
  const { t } = useLanguage();
  const router = useRouter();
  // There is one above the text and one below it.
  const id = useId();
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);

  return (
    <form
      className="ang-jump"
      onSubmit={(e) => {
        e.preventDefault();
        const ang = parseAng(text);
        setInvalid(ang === null);
        if (ang === null) return;
        setText("");
        router.push(byShabad ? `/shabad/at/${ang}` : `/read/${ang}`);
      }}
    >
      <label htmlFor={id} className="visually-hidden">{t.read.goTo}</label>
      <input
        id={id}
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setInvalid(false);
        }}
        inputMode="numeric"
        autoComplete="off"
        placeholder={t.read.goToRange}
        aria-invalid={invalid}
        aria-describedby={invalid ? `${id}-error` : undefined}
      />
      <button type="submit" className="pill-button">
        {t.read.goTo}
      </button>
      {invalid && (
        <p id={`${id}-error`} className="error" role="alert">
          {t.search.pageRangeError}
        </p>
      )}
    </form>
  );
}
