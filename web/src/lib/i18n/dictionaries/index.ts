// The single entry point for i18n — components import from here.
export type { Locale, Dictionary } from "./types";
export { inLocale, LOCALE_COOKIE, LOCALE_HEADER, LOCALES, withoutLocale } from "./types";

import type { Locale, Dictionary } from "./types";
import { en } from "./en";
import { es } from "./es";

export const DICTIONARIES: Record<Locale, Dictionary> = { en, es };
