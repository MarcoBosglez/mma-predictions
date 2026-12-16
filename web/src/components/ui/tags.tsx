"use client";

import { useLocale } from "@/components/providers/locale-provider";
import type { BoutKind } from "@/lib/derive";
import { cn } from "@/lib/utils";

const SMALL_TAG =
  "inline-flex h-5 items-center rounded-pill px-2 font-ui text-[10.5px] font-bold tracking-[.1em] whitespace-nowrap uppercase";

// "PICK" on the fighter the model favors, with its % in the main event.
export function PickTag({ pct }: { pct?: number }) {
  const { t } = useLocale();
  return (
    <span className={cn(SMALL_TAG, "bg-model text-model-ink")}>
      {t.common.pick}
      {pct !== undefined && ` · ${pct}%`}
    </span>
  );
}

export function MarketTag({ pct }: { pct: number }) {
  const { t } = useLocale();
  return (
    <span className={cn(SMALL_TAG, "bg-market text-market-ink")}>
      {t.common.market} · {pct}%
    </span>
  );
}

export function WinnerTag() {
  const { t } = useLocale();
  return <span className={cn(SMALL_TAG, "bg-ink text-bg")}>{t.past.winner}</span>;
}

const KIND_CLASS: Record<BoutKind, string> = {
  agree: "text-agree",
  upset: "bg-upset/14 text-upset",
  flip: "text-ink2",
  modelOnly: "text-model",
  noPick: "text-ink2",
};

export function KindTag({ kind }: { kind: BoutKind }) {
  const { t } = useLocale();
  return (
    <span
      className={cn(
        "inline-flex h-7 items-center rounded-pill border border-current px-[13px] font-ui text-xs font-bold tracking-[.08em] whitespace-nowrap uppercase",
        KIND_CLASS[kind],
      )}
    >
      {t.kind[kind]}
    </span>
  );
}
