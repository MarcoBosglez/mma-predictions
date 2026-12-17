"use client";

import { Check, X } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";
import { cn } from "@/lib/utils";

// Whether the pick was right, once the fight is over. Not W or L: those read like the fighter's result.
export function ResultBadge({ right, words = false }: { right: boolean; words?: boolean }) {
  const { t } = useLocale();
  const Icon = right ? Check : X;
  return (
    <span
      className={cn(
        "inline-flex h-[22px] min-w-[32px] flex-none items-center justify-center gap-1 rounded-pill px-2 text-xs font-bold",
        right ? "bg-won/18 text-won" : "bg-ink/10 text-ink2",
      )}
    >
      <Icon size={14} strokeWidth={3} aria-hidden="true" />
      <span className={cn(!words && "sr-only")}>{right ? t.past.right : t.past.wrong}</span>
    </span>
  );
}
