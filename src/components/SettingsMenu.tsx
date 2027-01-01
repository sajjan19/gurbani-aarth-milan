"use client";

import { useEffect, useRef, useState } from "react";
import { TEXT_SIZE_KEY, TEXT_SIZES, THEME_KEY, THEMES, type Theme } from "@/lib/display";
import { storedValue } from "@/lib/storedValue";
import { SlidersIcon } from "./icons";
import { useLanguage } from "./LanguageProvider";

const themeStore = storedValue(THEME_KEY);
const sizeStore = storedValue(TEXT_SIZE_KEY);

/** Text size and theme, behind one button in the header. */
export default function SettingsMenu() {
  const { t, n } = useLanguage();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const savedTheme = themeStore.use() as Theme | null;
  const theme = savedTheme && THEMES.includes(savedTheme) ? savedTheme : "light";
  const step = Math.max(0, TEXT_SIZES.indexOf(sizeStore.use() ?? "1"));

  useEffect(() => {
    if (theme === "light") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.style.setProperty("--text-scale", TEXT_SIZES[step]);
  }, [step]);

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const themeNames = { light: t.display.light, dark: t.display.dark, auto: t.display.auto };

  return (
    <div className="settings" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="settings-button"
        title={t.display.title}
        aria-expanded={open}
        aria-controls="settings-panel"
        onClick={() => setOpen(!open)}
      >
        <SlidersIcon />
        <span className="tool-label">{t.display.title}</span>
      </button>
      {/* Always there, as the phone menu shows it without the button. */}
      <div
        id="settings-panel"
        className={open ? "settings-panel open" : "settings-panel"}
        role="group"
        aria-label={t.display.title}
      >
        <p id="text-size-label">{t.display.textSize}</p>
        <div className="text-size" role="group" aria-labelledby="text-size-label">
          <button
            type="button"
            aria-label={t.display.smaller}
            disabled={step === 0}
            onClick={() => sizeStore.set(TEXT_SIZES[step - 1])}
          >
            A−
          </button>
          <span aria-live="polite">{n(Math.round(Number(TEXT_SIZES[step]) * 100))}%</span>
          <button
            type="button"
            aria-label={t.display.larger}
            disabled={step === TEXT_SIZES.length - 1}
            onClick={() => sizeStore.set(TEXT_SIZES[step + 1])}
          >
            A+
          </button>
        </div>
        <p id="theme-label">{t.display.theme}</p>
        <div className="theme-choice" role="group" aria-labelledby="theme-label">
          {THEMES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={theme === option}
              className={theme === option ? "active" : undefined}
              onClick={() => themeStore.set(option)}
            >
              {themeNames[option]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
