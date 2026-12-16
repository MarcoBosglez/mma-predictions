"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { cn } from "@/lib/utils";

// W or L for a pick, once the fight is over.
export function ResultBadge({ right }: { right: boolean }) {
  const { t } = useLocale();
  return (
    <span
      className={cn(
        "inline-flex h-[22px] min-w-[32px] flex-none items-center justify-center rounded-pill px-2 font-mono text-xs font-bold",
        right ? "bg-win/18 text-win" : "bg-loss/16 text-loss",
      )}
    >
      <span aria-hidden="true">{right ? "W" : "L"}</span>
      <span className="sr-only">{right ? t.past.won : t.past.lost}</span>
    </span>
  );
}
