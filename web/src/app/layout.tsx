import type { Metadata } from "next";
import { Anton, Archivo_Narrow, IBM_Plex_Mono, Inter_Tight } from "next/font/google";
import "./globals.css";

import { LocaleProvider } from "@/components/providers/locale-provider";
import { BackToTop } from "@/components/chrome/back-to-top";
import { Notice } from "@/components/chrome/notice";
import { SiteFooter } from "@/components/chrome/site-footer";
import { SiteHeader } from "@/components/chrome/site-header";
import { getLocale } from "@/lib/i18n/server";
import { AUTHOR, GITHUB, SITE_NAME, SITE_URL } from "@/lib/site";

// Headlines, names and big numbers.
const anton = Anton({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-anton",
  display: "swap",
});

// Labels, buttons and tags.
const archivoNarrow = Archivo_Narrow({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-archivo-narrow",
  display: "swap",
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
  display: "swap",
});

// Dates, country codes and numbers in tables.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  variable: "--font-plex-mono",
  display: "swap",
});

// Each page adds its own title and description with pageMeta (lib/seo.ts).
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: SITE_NAME,
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR, url: GITHUB }],
  // The code Google Search Console gives to prove the site is mine.
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${anton.variable} ${archivoNarrow.variable} ${interTight.variable} ${plexMono.variable}`}
    >
      <body>
        <LocaleProvider initial={locale}>
          <div className="poster">
            <div aria-hidden="true" className="poster-edge" />
            <div className="relative mx-auto max-w-[1180px] px-4 desk:px-7">
              <SiteHeader />
              <Notice />
              {children}
              <SiteFooter />
            </div>
          </div>
          <BackToTop />
        </LocaleProvider>
      </body>
    </html>
  );
}
