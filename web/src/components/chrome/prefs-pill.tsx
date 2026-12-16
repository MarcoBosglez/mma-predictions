"use client";

import { useTheme } from "next-themes";
import { useLocale } from "@/components/providers/locale-provider";

const BUTTON = "ui-label rounded-pill px-[15px] py-2 text-sm leading-tight transition-colors hover:bg-panel2";

// Each button shows what it switches to: the other theme, the other
// language.
export function PrefsPill() {
  const { t, locale, setLocale } = useLocale();
  const { resolvedTheme, setTheme } = useTheme();
  const nextLocale = locale === "en" ? "es" : "en";

  const themeLabel = (name: string) => (
    <>
      <span className="sr-only">{t.prefs.themePrefix} </span>
      {name}
      <span className="sr-only"> {t.prefs.themeSuffix}</span>
    </>
  );

  return (
    <div role="group" aria-label={t.prefs.group} className="glass inline-flex gap-1 rounded-pill p-[5px]">
      <button type="button" className={BUTTON} onClick={() => setTheme(resolvedTheme === "light" ? "dark" : "light")}>
        <span className="when-night">{themeLabel(t.prefs.paper)}</span>
        <span className="when-paper">{themeLabel(t.prefs.night)}</span>
      </button>
      <button type="button" lang={nextLocale} className={BUTTON} onClick={() => setLocale(nextLocale)}>
        {nextLocale.toUpperCase()}
        <span className="sr-only">, {t.prefs.switchLanguage}</span>
      </button>
    </div>
  );
}
