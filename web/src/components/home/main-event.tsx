"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { FighterMeta } from "@/components/ui/fighter-meta";
import { FighterPhoto } from "@/components/ui/fighter-photo";
import { FlagTab } from "@/components/ui/flag-tab";
import { MethodChart } from "@/components/ui/method-chart";
import { KindTag, MarketTag, PickTag } from "@/components/ui/tags";
import type { Card, Fighter } from "@/lib/data";
import { readBout, type Side, type Split } from "@/lib/derive";
import { weekdayDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const ROW =
  "grid grid-cols-[62px_30px_minmax(0,1fr)_30px] items-center gap-2.5 desk:grid-cols-[76px_36px_minmax(0,1fr)_36px] desk:gap-3";
const NUMBER = "font-display text-[22px] leading-none tracking-[.01em]";

function FighterCard({
  fighter,
  side,
  modelPct,
  marketPct,
}: {
  fighter: Fighter;
  side: Side;
  modelPct?: number; // set when the model picks this fighter
  marketPct?: number; // set when the market favors them
}) {
  return (
    <figure
      className={cn(
        "glass relative h-[250px] overflow-hidden rounded-card desk:h-[300px]",
        modelPct !== undefined && "border-model",
      )}
    >
      <FlagTab fighter={fighter} side={side} />
      <FighterPhoto fighter={fighter} large />
      <figcaption
        className={cn(
          "absolute inset-x-0 bottom-0 bg-linear-to-b from-transparent via-bg/70 to-bg px-3.5 pt-10 pb-4 desk:px-[18px]",
          side === "blue" && "text-right",
        )}
      >
        <div className="font-display text-[22px] leading-[1.1] tracking-[.01em] text-balance uppercase desk:text-[30px]">
          {fighter.name}
        </div>
        <FighterMeta fighter={fighter} side={side} />
        <div className={cn("mt-1.5 flex flex-wrap gap-1.5", side === "blue" && "justify-end")}>
          {modelPct !== undefined && <PickTag pct={modelPct} />}
          {marketPct !== undefined && <MarketTag pct={marketPct} />}
        </div>
      </figcaption>
    </figure>
  );
}

// Red's share on the left, blue's on the right. The favored side is
// solid and its number takes the color.
function SplitRow({ label, split, source }: { label: string; split: Split; source: "model" | "market" }) {
  const text = source === "model" ? "text-model" : "text-market";
  const solid = source === "model" ? "bg-model" : "bg-market";
  const faded = source === "model" ? "bg-model/35" : "bg-market/35";
  const redFavored = split.side === "red";

  return (
    <div className={ROW}>
      <span className={cn("kicker", text)}>{label}</span>
      <span className={cn(NUMBER, "text-right", redFavored ? text : "opacity-75")}>
        {split.red}
        <span className="sr-only">%</span>
      </span>
      <span aria-hidden="true" className="flex h-4 gap-[3px] overflow-hidden rounded-pill">
        <span className={redFavored ? solid : faded} style={{ width: `${split.red}%` }} />
        <span className={cn("flex-1", redFavored ? faded : solid)} />
      </span>
      <span className={cn(NUMBER, redFavored ? "opacity-75" : text)}>
        {split.blue}
        <span className="sr-only">%</span>
      </span>
    </div>
  );
}

// Grows from the middle toward the fighter the model rates higher than
// the market does.
function GapRow({ label, gap, side }: { label: string; gap: number; side: Side }) {
  const value = gap > 0 ? `+${gap}` : "0";
  return (
    <div className={ROW}>
      <span className="kicker text-ink2">{label}</span>
      <span className={cn(NUMBER, "text-right text-upset")}>{side === "red" && value}</span>
      <span aria-hidden="true" className="relative h-4">
        <span className="absolute inset-x-0 top-[7px] h-0.5 bg-line" />
        <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ink2" />
        <span
          className={cn("absolute inset-y-0.5 rounded-pill bg-upset", side === "red" ? "right-1/2" : "left-1/2")}
          // The full track is 100 points, so 1 point is 1% of the width.
          style={{ width: `${Math.min(gap, 50)}%` }}
        />
      </span>
      <span className={cn(NUMBER, "text-upset")}>{side === "blue" && value}</span>
    </div>
  );
}

export function MainEvent({ card }: { card: Card }) {
  const { t, locale } = useLocale();
  const bout = card.bouts.find((b) => b.position === "main-event") ?? card.bouts[0];
  const { model, market, kind, gap } = readBout(bout);

  const names = { red: bout.red.lastName, blue: bout.blue.lastName };
  const tags = (side: Side) => ({
    modelPct: model?.side === side ? model.pct : undefined,
    marketPct: market?.side === side ? market.pct : undefined,
  });

  let lean = t.hero.noPick;
  if (model && !market) lean = t.hero.modelOnly(names[model.side]);
  if (model && market) {
    lean =
      model.side === market.side
        ? t.hero.together(names[model.side])
        : t.hero.split(names[model.side], names[market.side]);
  }

  return (
    <section aria-labelledby="main-event" className="mt-[34px]">
      <p className="kicker text-center text-model">{t.hero.kicker(weekdayDate(card.date, locale))}</p>

      {/* On phones the two fighter cards share the first row and the
          bars go under them. */}
      <div className="mt-4 grid grid-cols-2 items-center gap-3 desk:grid-cols-[240px_minmax(0,1fr)_240px] desk:gap-8">
        <FighterCard fighter={bout.red} side="red" {...tags("red")} />

        <div className="@container order-last col-span-2 mt-3 desk:order-none desk:col-span-1 desk:mt-0">
          <h1
            id="main-event"
            className="text-center font-display leading-[.95] tracking-[.005em] text-balance uppercase"
            // Sized by name length, so both names stay on one line.
            style={{ fontSize: `clamp(28px, ${174 / (names.red.length + names.blue.length)}cqw, 96px)` }}
          >
            {names.red} <span className="align-[.5em] text-[.42em] text-accent">{t.hero.versus}</span> {names.blue}
          </h1>
          <div className="mt-[22px] flex flex-col gap-3.5">
            {model && <SplitRow label={t.common.model} split={model} source="model" />}
            {market && <SplitRow label={t.common.market} split={market} source="market" />}
            {gap && (
              <>
                <GapRow label={t.hero.gap} gap={gap.points} side={gap.side} />
                <div className="flex items-baseline justify-between gap-2 font-mono text-[11.5px] text-ink2">
                  <span className="whitespace-nowrap">← {names.red}</span>
                  <span className="text-center text-balance">
                    {gap.points > 0 ? t.hero.gapNote(gap.points, names[gap.side]) : t.hero.noGap}
                  </span>
                  <span className="whitespace-nowrap">{names.blue} →</span>
                </div>
              </>
            )}
          </div>
          <MethodChart bout={bout} className="mt-5 border-t border-line pt-4" />
        </div>

        <FighterCard fighter={bout.blue} side="blue" {...tags("blue")} />
      </div>

      <div className="mt-[18px] flex flex-wrap items-center justify-center gap-2.5">
        <KindTag kind={kind} />
        <span className="text-center text-[14.5px] text-balance text-ink2">
          {lean} {t.hero.fights(card.bouts.length)}
        </span>
      </div>
    </section>
  );
}
