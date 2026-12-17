"use client";

import { useLocale } from "@/components/providers/locale-provider";
import type { BoutKind } from "@/lib/derive";
import { cn } from "@/lib/utils";

// Only for fights that stand out: the pick goes against the betting odds, is close to 50/50, or is missing.
export function KindTag({ kind }: { kind: BoutKind }) {
  const { t } = useLocale();
  if (kind === "agree" || kind === "modelOnly") return null;
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-pill border border-current px-[13px] font-ui text-xs font-bold tracking-[.08em] whitespace-nowrap uppercase",
        kind === "upset" ? "bg-model/14 text-model" : "text-ink2",
      )}
    >
      {t.kind[kind]}
    </span>
  );
}
