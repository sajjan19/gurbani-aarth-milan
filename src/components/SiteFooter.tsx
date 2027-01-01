"use client";

import Link from "next/link";
import { useLanguage } from "./LanguageProvider";

export default function SiteFooter() {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <Link href="/feedback">{t.nav.feedback}</Link>
      <Link href="/contact">{t.nav.contact}</Link>
    </footer>
  );
}
