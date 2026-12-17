"use client";

import { FighterPanel } from "@/components/fight/fighter-panel";
import { PickSummary } from "@/components/fight/pick-summary";
import { useLocale } from "@/components/providers/locale-provider";
import { DetailsLink } from "@/components/ui/details-link";
import type { AnyBout, PastBout } from "@/lib/data";
import { readBout, readPastBout, type Side } from "@/lib/derive";
import { shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

// What one corner's panel needs to know about the fight.
export function corner(side: Side, bout: AnyBout, past?: PastBout) {
  const { model } = readBout(bout);
  const winner = past && readPastBout(past).winner;
  return {
    side,
    fighter: bout[side],
    pick: model?.side === side ? model.pct : undefined,
    won: winner ? winner === side : undefined,
    past: past !== undefined,
  };
}

// One fight on the next card, or on a past one with its result. The whole card opens its page.
export function FightCard({
  bout,
  past,
  date,
  as = "h3",
}: {
  bout: AnyBout;
  past?: PastBout;
  date: string;
  as?: "h2" | "h3";
}) {
  const { t, locale } = useLocale();
  const { model, market } = readBout(bout);

  let note = "";
  if (!model) note = bout.debuts.length > 0 ? t.card.debut(bout.debuts) : t.card.noStats;
  else if (past && !market) note = t.past.statsOnly;
  else if (bout.debuts.length > 0) note = t.card.debutPick(bout.debuts);

  const panel = "h-[250px] tablet:h-auto tablet:min-h-[290px]";
  return (
    <article className="glass relative overflow-hidden rounded-card transition-colors hover:bg-panel2">
      {/* Phones: the two fighters share the first row and the pick goes under them. */}
      <div className="grid grid-cols-2 tablet:grid-cols-[180px_minmax(0,1fr)_180px] desk:grid-cols-[230px_minmax(0,1fr)_230px]">
        <FighterPanel {...corner("red", bout, past)} as={as} className={panel} />
        <div className="order-last col-span-2 flex flex-col justify-center px-4 py-4 tablet:order-none tablet:col-span-1 desk:px-8">
          <PickSummary bout={bout} past={past}>
            {bout.position && (
              <span className="inline-flex h-7 items-center rounded-pill bg-accent px-3 font-ui text-xs font-bold tracking-[.08em] whitespace-nowrap text-accent-ink uppercase">
                {bout.position === "main-event" ? t.card.mainEvent : t.card.coMain}
              </span>
            )}
          </PickSummary>
          <DetailsLink bout={bout} cover className="mt-2.5 self-center" />
        </div>
        <FighterPanel {...corner("blue", bout, past)} as={as} className={panel} />
      </div>

      <div
        className="ui-label grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 border-t border-line px-3.5 py-2.5 text-[13px] tablet:grid-cols-[1fr_auto_1fr] tablet:px-5"
        style={{ background: bout.position ? "var(--foot-main)" : "var(--foot)" }}
      >
        <span>
          {[bout.titleBout && t.past.titleBout, bout.rounds && t.card.rounds(bout.rounds)].filter(Boolean).join(" • ")}
        </span>
        <span
          className={cn(
            "order-last col-span-2 font-sans font-semibold tracking-normal text-ink2 normal-case tablet:order-none tablet:col-span-1",
            !note && "max-tablet:hidden",
          )}
        >
          {note}
        </span>
        <span className="text-right">{shortDate(date, locale)}</span>
      </div>
    </article>
  );
}
