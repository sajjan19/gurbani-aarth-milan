"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";
import { useReadingPlace } from "@/components/useReadingPlace";
import AngJump from "./AngJump";

export default function ReadIndex() {
  const { t, n } = useLanguage();
  const place = useReadingPlace();

  return (
    <main className="page">
      <h1>{t.read.title}</h1>
      <p className="read-intro">{t.read.intro}</p>

      <div className="read-start">
        {place !== null && place > 1 && (
          <Link href={`/read/${place}`} className="read-button primary">
            {t.read.continueFrom(n(place))}
          </Link>
        )}
        <Link href="/read/1" className={place !== null && place > 1 ? "read-button" : "read-button primary"}>
          {t.read.start}
        </Link>
      </div>

      <AngJump />
    </main>
  );
}
