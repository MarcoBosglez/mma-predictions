"use client";

import Image from "next/image";
import { useLocale } from "@/components/providers/locale-provider";

const FLAG = { en: "/flags/us.svg", es: "/flags/mx.svg" };

// Shows the language you're reading: the US flag on the English version,
// the Mexican one on the Spanish version. Clicking swaps them.
export function LanguageButton() {
  const { t, locale, setLocale } = useLocale();
  const next = locale === "en" ? "es" : "en";
  return (
    <button
      type="button"
      lang={next}
      title={t.switchLanguage}
      aria-label={t.switchLanguage}
      onClick={() => setLocale(next)}
      className="glass ui-label inline-flex items-center gap-2 rounded-pill py-2.5 pr-4 pl-3 text-sm leading-tight transition-colors hover:bg-panel2"
    >
      <Image src={FLAG[locale]} alt="" width={27} height={18} unoptimized className="rounded-[3px]" />
      {locale.toUpperCase()}
    </button>
  );
}
