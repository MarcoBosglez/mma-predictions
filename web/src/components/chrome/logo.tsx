"use client";

import { useLocale } from "@/components/providers/locale-provider";

// Placeholder wordmark. Swap the markup here when the real logo exists;
// nothing else depends on it.
export function Logo() {
  const { t } = useLocale();
  return (
    <span className="inline-flex flex-col leading-[.9]">
      <span className="font-display text-[30px] tracking-[.01em] uppercase">
        MMA <span className="text-accent">Preds</span>
      </span>
      <span className="mt-1 font-mono text-[9px] leading-tight tracking-[.1em] text-ink2 desk:text-[11px]">
        {t.logo.tagline}
      </span>
    </span>
  );
}
