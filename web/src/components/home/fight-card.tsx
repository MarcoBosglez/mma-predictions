"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { FighterMeta } from "@/components/ui/fighter-meta";
import { FighterPhoto } from "@/components/ui/fighter-photo";
import { FlagTab } from "@/components/ui/flag-tab";
import { KindTag, PickTag } from "@/components/ui/tags";
import type { Bout, Fighter } from "@/lib/data";
import { readBout, type Side, type Split } from "@/lib/derive";
import { shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

function Corner({ fighter, side, picked }: { fighter: Fighter; side: Side; picked: boolean }) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2.5 tablet:gap-3.5",
        side === "blue" && "flex-row-reverse text-right",
      )}
    >
      <span
        className={cn(
          "relative size-11 flex-none overflow-hidden rounded-pill border-2 bg-panel2 tablet:size-14",
          picked ? "border-model ring-3 ring-model/25" : "border-line",
        )}
      >
        <FighterPhoto fighter={fighter} />
      </span>
      <div className="min-w-0">
        <h3 className="font-display text-[17px] leading-[1.1] tracking-[.01em] uppercase tablet:truncate tablet:text-[23px]">
          {fighter.name}
        </h3>
        <FighterMeta fighter={fighter} side={side} />
        {picked && (
          <div className={cn("mt-1.5 flex", side === "blue" && "justify-end")}>
            <PickTag />
          </div>
        )}
      </div>
    </div>
  );
}

// The fill is red's share, measured from the left; the tick marks 50%.
// Without a number the bar stays empty and `missing` says why.
function CompareRow({
  label,
  split,
  missing,
  names,
  source,
}: {
  label: string;
  split: Split | null;
  missing: string;
  names: Record<Side, string>;
  source: "model" | "market";
}) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-[13px] tablet:grid-cols-[74px_minmax(0,1fr)_200px]">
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
        <span>
          <b>
            {names[split.side]} {split.pct}%
          </b>{" "}
          <span className="font-mono text-xs text-ink2">
            · {split.red}–{split.blue}
          </span>
        </span>
      ) : (
        <span className="text-ink2">{missing}</span>
      )}
    </div>
  );
}

export function FightCard({ bout, date }: { bout: Bout; date: string }) {
  const { t, locale } = useLocale();
  const { model, market, kind, gap } = readBout(bout);
  const names = { red: bout.red.lastName, blue: bout.blue.lastName };

  let footnote = t.card.gap(gap?.points ?? 0);
  if (kind === "upset") footnote = t.card.against;
  else if (kind === "modelOnly") footnote = t.card.statsOnly;
  else if (kind === "noPick") footnote = bout.debuts.length > 0 ? t.card.debut(bout.debuts) : t.card.noStats;

  return (
    <article className={cn("glass relative overflow-hidden rounded-card", kind === "upset" && "border-upset")}>
      <FlagTab fighter={bout.red} side="red" />
      <FlagTab fighter={bout.blue} side="blue" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[30px] left-1/2 -translate-x-1/2 font-display text-[104px] leading-none tracking-[-.02em] opacity-5"
      >
        VS
      </span>

      {/* Phones: badges on top between the flags, then both fighters on
          one row. From `tablet` up the badges move between them. */}
      <div className="relative grid grid-cols-2 items-center gap-3 px-3.5 pt-3 pb-4 tablet:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] tablet:gap-4 tablet:px-[22px] tablet:pt-[46px]">
        <Corner fighter={bout.red} side="red" picked={model?.side === "red"} />
        <div className="order-first col-span-2 mx-12 flex min-h-7 flex-wrap items-center justify-center gap-2 tablet:order-none tablet:col-span-1 tablet:mx-0 tablet:flex-col">
          {bout.position && (
            <span className="inline-flex h-6 items-center rounded-pill bg-accent px-3 font-ui text-[11px] font-bold tracking-[.1em] whitespace-nowrap text-accent-ink uppercase">
              {bout.position === "main-event" ? t.card.mainEvent : t.card.coMain}
            </span>
          )}
          <KindTag kind={kind} />
        </div>
        <Corner fighter={bout.blue} side="blue" picked={model?.side === "blue"} />
      </div>

      <div className="relative flex flex-col gap-2 px-3.5 pb-3.5 tablet:px-[22px]">
        <CompareRow label={t.common.model} split={model} missing={t.card.noPick} names={names} source="model" />
        <CompareRow label={t.common.market} split={market} missing={t.card.noMarket} names={names} source="market" />
      </div>

      <div
        className="ui-label grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 border-t border-line px-3.5 py-2.5 text-[13px] tablet:grid-cols-[1fr_auto_1fr] tablet:px-5"
        style={{ background: bout.position ? "var(--foot-main)" : "var(--foot)" }}
      >
        <span>
          {t.weight[bout.weightClass]} • {t.card.rounds(bout.rounds)}
        </span>
        <span className="order-last col-span-2 font-sans font-semibold tracking-normal text-ink2 normal-case tablet:order-none tablet:col-span-1">
          {footnote}
        </span>
        <span className="text-right">{shortDate(date, locale)}</span>
      </div>
    </article>
  );
}
