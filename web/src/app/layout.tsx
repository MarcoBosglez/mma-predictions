import type { Metadata } from "next";
import { Anton, Archivo_Narrow, IBM_Plex_Mono, Inter_Tight } from "next/font/google";
import "./globals.css";

import { ThemeProvider } from "@/components/providers/theme-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { Notice } from "@/components/chrome/notice";
import { SiteFooter } from "@/components/chrome/site-footer";
import { SiteHeader } from "@/components/chrome/site-header";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";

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

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: { default: "MMA Preds", template: "%s · MMA Preds" },
    description: DICTIONARIES[await getLocale()].description,
  };
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${anton.variable} ${archivoNarrow.variable} ${interTight.variable} ${plexMono.variable}`}
    >
      <body>
        {/* Follows the system setting until the visitor uses the toggle;
            next-themes saves that choice in localStorage. */}
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          value={{ dark: "theme-night", light: "theme-paper" }}
        >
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
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
