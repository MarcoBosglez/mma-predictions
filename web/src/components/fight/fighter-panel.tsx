"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { LastFights } from "@/components/fight/last-fights";
import { FighterMeta } from "@/components/ui/fighter-meta";
import { FighterPhoto } from "@/components/ui/fighter-photo";
import { FlagTab } from "@/components/ui/flag-tab";
import type { AnyBout } from "@/lib/data";
import type { Side } from "@/lib/derive";
import { cn } from "@/lib/utils";

const STRIP = "ui-label flex h-8 items-center justify-center text-xs whitespace-nowrap max-tablet:tracking-[.03em] desk:h-9 desk:text-sm";

// One fighter, big. Before the fight, the model's pick is on orange. After it, the winner is on
// green and the loser's photo goes gray, and the pick only keeps a small tag.
export function FighterPanel({
  fighter,
  side,
  pick,
  won,
  past = false,
  large = false,
  as: Name = "h3",
  className,
}: {
  fighter: AnyBout[Side];
  side: Side;
  pick?: number; // the model's % when it picks this fighter
  won?: boolean; // once somebody has won
  past?: boolean; // on a card that's over
  large?: boolean; // the main event, and a fight's own page
  as?: "h2" | "h3" | "p";
  className?: string;
}) {
  const { t } = useLocale();
  const over = won !== undefined;
  const picked = pick !== undefined;

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        won ? "panel-won" : won === false ? "panel-lost" : picked ? "panel-pick" : "panel-other",
        className,
      )}
    >
      <FlagTab fighter={fighter} side={side} />
      <span className={cn("absolute inset-0", won === false && "opacity-60 grayscale")}>
        <FighterPhoto fighter={fighter} large={large} />
      </span>
      <div className="absolute inset-x-0 bottom-0">
        <div
          className={cn(
            "bg-linear-to-b from-transparent via-bg/70 to-bg/95 px-3 pt-12 pb-2.5 desk:px-4",
            side === "blue" && "text-right",
          )}
        >
          {over && picked && (
            <span className="mb-1.5 inline-flex h-5 items-center rounded-pill border border-model bg-bg/60 px-2 font-ui text-[10.5px] font-bold tracking-[.1em] text-model uppercase">
              {t.card.ourPick}
            </span>
          )}
          <Name
            className={cn(
              "font-display leading-[1.08] tracking-[.01em] text-balance uppercase",
              large ? "text-[22px] desk:text-[32px]" : "text-[19px] desk:text-[24px]",
              won === false && "text-ink2",
            )}
          >
            {fighter.name}
          </Name>
          <FighterMeta fighter={fighter} side={side} />
          {fighter.lastFights && <LastFights fights={fighter.lastFights} past={past} side={side} />}
        </div>
        {won && <p className={cn(STRIP, "bg-won text-won-ink")}>{t.past.winner}</p>}
        {!over && picked && (
          <p className={cn(STRIP, "bg-model text-model-ink")}>
            {t.card.ourPick}: {pick}%
          </p>
        )}
      </div>
    </div>
  );
}
