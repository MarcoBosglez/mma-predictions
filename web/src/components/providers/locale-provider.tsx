"use client";

import { createContext, useContext, useState } from "react";
import { DICTIONARIES, LOCALE_COOKIE, type Dictionary, type Locale } from "@/lib/i18n/dictionaries";

type LocaleContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Dictionary;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

// The server picks the first language (see lib/i18n/server.ts). Using the
// toggle saves the choice in a cookie, so the server knows it next time.
export function LocaleProvider({ initial, children }: { initial: Locale; children: React.ReactNode }) {
  const [locale, setState] = useState(initial);

  const setLocale = (next: Locale) => {
    setState(next);
    document.documentElement.lang = next;
    try {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    } catch {
      // Cookies blocked: the choice lasts until the page reloads.
    }
  };

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t: DICTIONARIES[locale] }}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used within LocaleProvider");
  return ctx;
}
