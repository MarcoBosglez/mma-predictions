"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { cn } from "@/lib/utils";

// "MODEL 6/9": fights called right out of the ones that count.
export function Score({
  source,
  right,
  total,
  large = false,
}: {
  source: "model" | "market";
  right: number;
  total: number;
  large?: boolean;
}) {
  const { t } = useLocale();
  return (
    <span className="block">
      <span className={cn("kicker block", source === "model" ? "text-model" : "text-market")}>{t.common[source]}</span>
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
