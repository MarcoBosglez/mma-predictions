"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { cn } from "@/lib/utils";

// "PICKS RIGHT 6/9", out of the fights that count.
export function Score({ right, total, large = false }: { right: number; total: number; large?: boolean }) {
  const { t } = useLocale();
  return (
    <span className="block">
      <span className="kicker block whitespace-nowrap text-model">{t.compare.right}</span>
      <span className={cn("mt-1 block font-display leading-none tracking-[.01em]", large ? "text-[42px]" : "text-[24px]")}>
        {right}/{total}
      </span>
    </span>
  );
}

export function BacktestNote({ className }: { className?: string }) {
  const { t } = useLocale();
  return (
    <p className={cn("max-w-[80ch] text-[13px] leading-normal text-ink2", className)}>
      <b>{t.accuracy.backtestTitle}</b> {t.accuracy.backtestNote}
    </p>
  );
}
