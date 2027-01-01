"use client";

import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";

export default function NotFound() {
  const { t } = useLanguage();

  return (
    <main className="page not-found">
      <h1>{t.notFound.title}</h1>
      <p>{t.notFound.body}</p>
      <div>
        <Link href="/" className="read-button primary">
          {t.nav.search}
        </Link>
        <Link href="/read" className="read-button">
          {t.nav.read}
        </Link>
      </div>
    </main>
  );
}
