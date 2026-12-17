import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, LOCALE_HEADER, LOCALES, type Locale } from "./dictionaries";

// Countries where Spanish is the main language, plus Puerto Rico.
const SPANISH = new Set("AR BO CL CO CR CU DO EC ES GQ GT HN MX NI PA PE PR PY SV UY VE".split(" "));

// On /es addresses it's always Spanish (src/proxy.ts). Everywhere else the
// visitor's own choice wins. Without one, Vercel tells us the country
// of their IP address: Spanish-speaking ones get Spanish, the rest English.
export async function getLocale(): Promise<Locale> {
  if ((await headers()).get(LOCALE_HEADER) === "es") return "es";
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  const country = (await headers()).get("x-vercel-ip-country");
  return LOCALES.find((l) => l === saved) ?? (country && SPANISH.has(country) ? "es" : "en");
}
