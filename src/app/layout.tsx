import type { Metadata } from "next";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import SkipLink from "@/components/SkipLink";
import ScrollToTopButton from "@/components/ScrollToTopButton";
import { LanguageProvider } from "@/components/LanguageProvider";
import { DISPLAY_SCRIPT } from "@/lib/display";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gurbani Arth Milaan",
  description: "Search the Guru Granth Sahib with translations from multiple researchers",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // The script sets the theme and text size on this element before React
    // starts, which React would otherwise report as a mismatch.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: DISPLAY_SCRIPT }} />
      </head>
      <body>
        <LanguageProvider>
          <SkipLink />
          <SiteHeader />
          {/* Where the skip link leads. */}
          <div id="content" tabIndex={-1}>
            {children}
          </div>
          <SiteFooter />
          <ScrollToTopButton />
        </LanguageProvider>
      </body>
    </html>
  );
}
