"use client";

import Link from "next/link";
import { useLanguage } from "./LanguageProvider";

export default function SiteFooter() {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
      <p>© {t.footer.institute}</p>
      <div>
        <Link href="/about">{t.nav.about}</Link>
        <Link href="/feedback">{t.nav.feedback}</Link>
        <Link href="/contact">{t.nav.contact}</Link>
      </div>
    </footer>
  );
}
