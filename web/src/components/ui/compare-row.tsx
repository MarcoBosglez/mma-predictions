"use client";

import { ResultBadge } from "@/components/ui/result-badge";
import type { Side, Split } from "@/lib/derive";
import { cn } from "@/lib/utils";

// The fill is red's share, measured from the left; the tick marks 50%.
// Without a number the bar stays empty and `missing` says why.
export function CompareRow({
  label,
  split,
  missing,
  names,
  source,
  right,
}: {
  label: string;
  split: Split | null;
  missing: string;
  names: Record<Side, string>;
  source: "model" | "market";
  right?: boolean; // past fights: whether it called the winner
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-[13px] tablet:grid-cols-[74px_minmax(0,1fr)_240px]">
      <span
        className={cn(
          "font-ui text-[11px] font-bold tracking-[.12em] uppercase",
          source === "model" ? "text-model" : "text-market",
        )}
      >
        {label}
      </span>
      <span
        aria-hidden="true"
        className="relative order-last col-span-2 h-[9px] overflow-hidden rounded-pill bg-track tablet:order-none tablet:col-span-1"
      >
        {split && (
          <span
            className={cn("absolute inset-y-0 left-0 rounded-pill", source === "model" ? "bg-model" : "bg-market")}
            style={{ width: `${split.red}%` }}
          />
        )}
        <span className="absolute inset-y-0 left-1/2 w-0.5 bg-bg opacity-90" />
      </span>
      {split ? (
        <span className="flex items-center justify-between gap-2">
          <span className="whitespace-nowrap">
            <b>
              {names[split.side]} {split.pct}%
            </b>{" "}
            <span className="font-mono text-xs text-ink2">
              · {split.red}–{split.blue}
            </span>
          </span>
          {right !== undefined && <ResultBadge right={right} />}
        </span>
      ) : (
        <span className="text-ink2">{missing}</span>
      )}
    </div>
  );
}
