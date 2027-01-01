"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { parseAng } from "@/lib/ang";

/** Goes straight to an Ang by number. */
export default function AngJump() {
  const { t } = useLanguage();
  const router = useRouter();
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
        router.push(`/read/${ang}`);
      }}
    >
      <label htmlFor="ang-jump">{t.read.goTo}</label>
      <input
        id="ang-jump"
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          setInvalid(false);
        }}
        inputMode="numeric"
        autoComplete="off"
        placeholder={t.read.goToRange}
        aria-invalid={invalid}
        aria-describedby={invalid ? "ang-jump-error" : undefined}
      />
      <button type="submit" className="pill-button">
        {t.read.go}
      </button>
      {invalid && (
        <p id="ang-jump-error" className="error" role="alert">
          {t.search.pageRangeError}
        </p>
      )}
    </form>
  );
}
