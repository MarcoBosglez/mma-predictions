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

// "Sat, Dec 13" / "sáb 13 dic"
export function weekdayDate(iso: string, locale: Locale) {
  const day = NAMES[locale].days[new Date(`${iso}T00:00:00Z`).getUTCDay()];
  return locale === "es" ? `${day} ${shortDate(iso, locale)}` : `${day}, ${shortDate(iso, locale)}`;
}
