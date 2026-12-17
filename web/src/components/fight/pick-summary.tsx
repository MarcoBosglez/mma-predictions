"use client";

import { EditorNote } from "@/components/fight/editor-note";
import { useLocale } from "@/components/providers/locale-provider";
import { MethodChart } from "@/components/ui/method-chart";
import { ResultBadge } from "@/components/ui/result-badge";
import { KindTag } from "@/components/ui/tags";
import type { AnyBout, PastBout } from "@/lib/data";
import { pickedRight, readBout, readPastBout, type Split } from "@/lib/derive";
import { cn } from "@/lib/utils";

// Each fighter's chance on their own side. The pick is solid, the other one faded.
function ChanceBar({ split, names }: { split: Split; names: Record<"red" | "blue", string> }) {
  const number = "w-[46px] font-display text-[22px] leading-none tracking-[.01em]";
  const redPicked = split.side === "red";
  return (
    <div className="flex items-center gap-2.5">
      <span className={cn(number, redPicked ? "text-model" : "text-ink2")}>
        <span className="sr-only">{names.red} </span>
        {split.red}%
      </span>
      <span aria-hidden="true" className="flex h-4 flex-1 gap-[3px] overflow-hidden rounded-pill">
        <span className={redPicked ? "bg-model" : "bg-model/25"} style={{ width: `${split.red}%` }} />
        <span className={cn("flex-1", redPicked ? "bg-model/25" : "bg-model")} />
      </span>
      <span className={cn(number, "text-right", redPicked ? "text-ink2" : "text-model")}>
        <span className="sr-only">{names.blue} </span>
        {split.blue}%
      </span>
    </div>
  );
}

// What goes between the two fighters: our pick, or who won and whether we called it. The betting
// odds only get a line at the bottom.
export function PickSummary({
  bout,
  past,
  large = false,
  children,
}: {
  bout: AnyBout;
  past?: PastBout; // once it's over
  large?: boolean;
  children?: React.ReactNode; // first in the row on top
}) {
  const { t } = useLocale();
  const { model, market, kind } = readBout(bout);
  const names = { red: bout.red.lastName, blue: bout.blue.lastName };
  const winner = past && readPastBout(past).winner;
  const right = past && pickedRight(past);
  const facts = [
    t.weight[bout.weightClass],
    large && bout.titleBout && t.fight.title, // the small cards have these two at the bottom
    large && bout.rounds && t.card.rounds(bout.rounds),
  ];

  const title = cn(
    "mt-1 font-display leading-[1.05] tracking-[.01em] text-balance uppercase",
    large ? "text-[36px] desk:text-[46px]" : "text-[30px] desk:text-[36px]",
  );
  const pick = model && `${names[model.side]} ${model.pct}%`;
  const note = bout.note && <EditorNote note={bout.note} />;

  let odds = past ? t.past.noOdds : t.card.noOdds;
  if (market) {
    odds = (past ? t.past.odds : t.card.odds)(names[market.side], market.pct, model ? model.side === market.side : undefined);
  }

  return (
    <div className="text-center">
      <div className="mb-3 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2">
        {children}
        <span className="ui-label text-[15px]">{facts.filter(Boolean).join(" · ")}</span>
        <KindTag kind={kind} />
      </div>

      {past ? (
        <>
          <p className={cn("kicker", winner ? "text-won" : "text-ink2")}>{winner ? t.past.winner : t.past.noWinner}</p>
          <p className={title}>{winner ? names[winner] : past.result === "draw" ? t.past.draw : t.past.noContest}</p>
          <p className="mt-1 text-[13px] font-semibold text-ink2">
            {past.result !== "nc" && <>{t.method[past.method]} · </>}R{past.round} · {past.time}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[15px]">
            {pick ? (
              <span>
                {t.card.ourPick}: <b className="text-model">{pick}</b>
              </span>
            ) : (
              <span className="text-ink2">{t.card.noPick}</span>
            )}
            {note}
            {right !== undefined && <ResultBadge right={right} words />}
          </div>
        </>
      ) : model ? (
        <>
          <p className="kicker text-model">{t.card.ourPick}</p>
          <div className="flex items-center justify-center gap-3">
            <p className={title}>
              {names[model.side]} <span className="text-model">{model.pct}%</span>
            </p>
            {note}
          </div>
        </>
      ) : (
        <div className="flex items-center justify-center gap-3">
          <p className={cn(title, "text-ink2")}>{t.card.noPick}</p>
          {note}
        </div>
      )}

      {model && (
        <div className="mt-3">
          <ChanceBar split={model} names={names} />
        </div>
      )}
      <MethodChart bout={bout} className="mt-4 border-t border-line pt-3 text-left" />
      <p className="mt-3 text-[13px] text-ink2">{odds}</p>
    </div>
  );
}
