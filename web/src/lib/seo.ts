// What Google and link previews read about each page.
import type { Metadata } from "next";
import { inLocale, LOCALES, type Locale } from "@/lib/i18n/dictionaries";
import { SITE_NAME, SITE_URL } from "@/lib/site";

// Both languages of a page, so Google shows the right one to each person.
export const languages = (path: string) => ({
  ...Object.fromEntries(LOCALES.map((l) => [l, SITE_URL + inLocale(path, l)])),
  "x-default": SITE_URL + path,
});

// `path` is the English address: "/", "/past"...
export function pageMeta(
  path: string,
  locale: Locale,
  { title, description }: { title: string; description: string },
  preview = "/opengraph-image",
): Metadata {
  const url = SITE_URL + inLocale(path, locale);
  const image = { url: preview, width: 1200, height: 630, alt: title };
  return {
    title: { absolute: `${title} | ${SITE_NAME}` },
    description,
    alternates: { canonical: url, languages: languages(path) },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: locale === "es" ? "es_MX" : "en_US",
      url,
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

// "UFC Fight Night: Rodriguez vs. Garcia" in full, and "UFC Rodriguez vs. Garcia" to fit in a title.
export function eventNames({ series, title }: { series?: string; title: string }) {
  if (!series) return { event: title, name: title };
  return { event: `${series}: ${title}`, name: `${/^UFC \d+$/.test(series) ? series : "UFC"} ${title}` };
}
