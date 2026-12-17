"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { Mantis } from "@/components/ui/mantis";
import { SITE_NAME } from "@/lib/site";

export function Logo() {
  const { t } = useLocale();
  return (
    <span className="inline-flex items-center gap-2.5">
      <Mantis size={48} className="flex-none" />
      <span className="inline-flex flex-col leading-[.9]">
        <span className="font-display text-[30px] tracking-[.01em] uppercase">{SITE_NAME}</span>
        <span className="mt-1 font-mono text-[9px] leading-tight tracking-[.1em] text-ink2 desk:text-[11px]">
          {t.logo.tagline}
        </span>
      </span>
    </span>
  );
}
