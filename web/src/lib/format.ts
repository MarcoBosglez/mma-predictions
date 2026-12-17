import type { Locale } from "@/lib/i18n/dictionaries";

// Hand-written names instead of Intl: Node and browsers can ship
// different locale data ("sep" / "sept"), which breaks hydration.
const NAMES: Record<Locale, { days: string[]; months: string[] }> = {
  en: {
    days: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  },
  es: {
    days: ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"],
    months: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
  },
};

// "Dec 13" / "13 dic"
export function shortDate(iso: string, locale: Locale) {
  const date = new Date(`${iso}T00:00:00Z`);
  const month = NAMES[locale].months[date.getUTCMonth()];
  const day = date.getUTCDate();
  return locale === "es" ? `${day} ${month}` : `${month} ${day}`;
}

// "Dec 13, 2026" / "13 dic 2026"
export const dateWithYear = (iso: string, locale: Locale) =>
  `${shortDate(iso, locale)}${locale === "es" ? "" : ","} ${iso.slice(0, 4)}`;

// "Sat, Dec 13" / "sáb 13 dic"
export function weekdayDate(iso: string, locale: Locale) {
  const day = NAMES[locale].days[new Date(`${iso}T00:00:00Z`).getUTCDay()];
  return locale === "es" ? `${day} ${shortDate(iso, locale)}` : `${day}, ${shortDate(iso, locale)}`;
}

const FULL_MONTHS: Record<Locale, string[]> = {
  en: "January February March April May June July August September October November December".split(" "),
  es: "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" "),
};

// "2026-12" -> "December 2026" / "diciembre 2026"
export function monthYear(month: string, locale: Locale) {
  const [year, number] = month.split("-");
  return `${FULL_MONTHS[locale][Number(number) - 1]} ${year}`;
}

// "January 16, 2027" / "16 de enero de 2027"
export function longDate(iso: string, locale: Locale) {
  const [year, month, day] = iso.split("-").map(Number);
  const name = FULL_MONTHS[locale][month - 1];
  return locale === "es" ? `${day} de ${name} de ${year}` : `${name} ${day}, ${year}`;
}

// 5'11" / "180 cm"
export function height(cm: number, locale: Locale) {
  const inches = Math.round(cm / 2.54);
  return locale === "es" ? `${Math.round(cm)} cm` : `${Math.floor(inches / 12)}'${inches % 12}"`;
}

// 75" / "191 cm"
export const reach = (cm: number, locale: Locale) =>
  locale === "es" ? `${Math.round(cm)} cm` : `${Math.round((cm / 2.54) * 10) / 10}"`;

// "9,048". Written by hand for the same reason as the names above.
export const thousands = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ",");
