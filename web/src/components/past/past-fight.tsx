"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { Avatar } from "@/components/ui/avatar";
import { CompareRow } from "@/components/ui/compare-row";
import { FlagTab } from "@/components/ui/flag-tab";
import { KindTag, PickTag, WinnerTag } from "@/components/ui/tags";
import type { PastBout, PastFighter } from "@/lib/data";
import { readPastBout, type Side } from "@/lib/derive";
import { cn } from "@/lib/utils";

function Corner({
  fighter,
  side,
  won,
  lost,
  picked,
}: {
  fighter: PastFighter;
  side: Side;
  won: boolean;
  lost: boolean;
  picked: boolean;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2.5 tablet:gap-3.5",
        side === "blue" && "flex-row-reverse text-right",
      )}
    >
      <Avatar fighter={fighter} picked={picked} className={cn("size-12 tablet:size-[68px]", lost && "saturate-50")} />
      <div className="min-w-0">
        <h2
          className={cn(
            "font-display text-[17px] leading-[1.1] tracking-[.01em] uppercase tablet:text-[25px]",
            lost && "text-ink2",
          )}
        >
          {fighter.name}
        </h2>
        <div className={cn("mt-1.5 flex min-h-5 flex-wrap gap-1.5", side === "blue" && "justify-end")}>
          {won && <WinnerTag />}
          {picked && <PickTag />}
        </div>
      </div>
    </div>
  );
}

// The same layout as a fight on the next card, plus who won and which
// side called it. Fights that don't count show their numbers but no W/L.
export function PastFight({ bout }: { bout: PastBout }) {
  const { t } = useLocale();
  const { model, market, kind, gap, winner, scored } = readPastBout(bout);
  const names = { red: bout.red.lastName, blue: bout.blue.lastName };
  const position = [t.card.mainEvent, t.card.coMain][bout.order];

  const ending = `R${bout.round} · ${bout.time}`;
  const noWinner = bout.result === "draw" ? t.past.draw : t.past.noContest;

  let footnote = t.card.gap(gap?.points ?? 0);
  if (!model) footnote = bout.debuts.length > 0 ? t.card.debut(bout.debuts) : t.card.noStats;
  else if (!winner) footnote = t.past.noWinner;
  else if (!market) footnote = t.past.statsOnly;
  else if (kind === "upset") footnote = t.card.against;

  const corner = (side: Side) => ({
    side,
    fighter: bout[side],
    won: winner === side,
    lost: winner !== null && winner !== side,
    picked: model?.side === side,
  });

  return (
    <article className={cn("glass relative overflow-hidden rounded-card", kind === "upset" && "border-upset")}>
      <FlagTab fighter={bout.red} side="red" />
      <FlagTab fighter={bout.blue} side="blue" />
      <div className="relative grid grid-cols-2 items-center gap-3 px-3.5 pt-3 pb-3.5 tablet:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] tablet:gap-4 tablet:px-[22px] tablet:pt-[46px]">
        <Corner {...corner("red")} />
        <div className="order-first col-span-2 mx-12 flex min-h-7 flex-wrap items-center justify-center gap-2 tablet:order-none tablet:col-span-1 tablet:mx-0">
          {position && (
            <span className="inline-flex h-6 items-center rounded-pill bg-accent px-3 font-ui text-[11px] font-bold tracking-[.1em] whitespace-nowrap text-accent-ink uppercase">
              {position}
            </span>
          )}
          {!winner && (
            <span className="inline-flex h-7 items-center rounded-pill bg-ink px-[13px] font-ui text-xs font-bold tracking-[.08em] whitespace-nowrap text-bg uppercase">
              {noWinner}
            </span>
          )}
          <KindTag kind={kind} />
        </div>
        <Corner {...corner("blue")} />
      </div>

      <div className="flex flex-col gap-2 px-3.5 pb-3.5 tablet:px-[22px]">
        <CompareRow
          label={t.common.model}
          split={model}
          missing={t.card.noPick}
          names={names}
          source="model"
          right={scored ? model?.side === winner : undefined}
        />
        <CompareRow
          label={t.common.market}
          split={market}
          missing={t.past.noMarket}
          names={names}
          source="market"
          right={scored ? market?.side === winner : undefined}
        />
      </div>

      <div
        className="ui-label grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 border-t border-line px-3.5 py-2.5 text-[13px] tablet:grid-cols-[1fr_auto_1fr] tablet:px-5"
        style={{ background: position ? "var(--foot-main)" : "var(--foot)" }}
      >
        <span>
          {t.weight[bout.weightClass]}
          {bout.titleBout && <> • {t.past.titleBout}</>}
        </span>
        <span className="order-last col-span-2 font-sans font-semibold tracking-normal text-ink2 normal-case tablet:order-none tablet:col-span-1">
          {footnote}
        </span>
        <span className="text-right">
          {winner || bout.result === "draw" ? <>{t.method[bout.method]} · </> : null}
          {ending}
        </span>
      </div>
    </article>
  );
}
