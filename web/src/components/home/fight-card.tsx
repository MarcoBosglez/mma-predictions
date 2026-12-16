"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { Avatar } from "@/components/ui/avatar";
import { CompareRow } from "@/components/ui/compare-row";
import { FighterMeta } from "@/components/ui/fighter-meta";
import { FlagTab } from "@/components/ui/flag-tab";
import { MethodChart } from "@/components/ui/method-chart";
import { KindTag, PickTag } from "@/components/ui/tags";
import type { Bout, Fighter } from "@/lib/data";
import { readBout, type Side } from "@/lib/derive";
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
      <Avatar fighter={fighter} picked={picked} className="size-11 tablet:size-14" />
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
        <MethodChart bout={bout} className="mt-1.5 border-t border-line pt-3" />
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
