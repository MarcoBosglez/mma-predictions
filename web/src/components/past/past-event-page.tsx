"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { FightCard } from "@/components/fight/fight-card";
import { BacktestNote, Score } from "@/components/past/score";
import { useLocale } from "@/components/providers/locale-provider";
import type { PastEvent } from "@/lib/data";
import { logLossVerdict, scoreCard } from "@/lib/derive";
import { weekdayDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const VERDICT_CLASS = { model: "text-model", market: "text-market", even: "text-ink2" };

export function PastEventPage({ event }: { event: PastEvent }) {
  const { t, locale } = useLocale();
  const { model, market, fights } = scoreCard(event.bouts);
  const verdict = logLossVerdict(event);

  return (
    <main className="pt-8">
      <Link href="/past" className="ui-label inline-flex items-center gap-1 rounded-pill text-sm text-ink2 hover:text-ink">
        <ChevronLeft size={18} aria-hidden="true" /> {t.past.back}
      </Link>

      <p className="kicker mt-5 text-model">
        {event.series && <>{event.series} · </>}
        {weekdayDate(event.date, locale)} {event.date.slice(0, 4)} · {t.past.event}
      </p>
      <h1 className="mt-2 font-display text-[clamp(34px,7vw,68px)] leading-none tracking-[.005em] text-balance uppercase">
        {event.title}
      </h1>

      <div className="glass mt-6 rounded-card px-5 py-[18px]">
        <div className="flex flex-wrap gap-x-10 gap-y-4">
          <Score source="model" right={model} total={fights} large />
          <Score source="market" right={market} total={fights} large />
          <div>
            <span className="kicker block text-ink2">
              {t.past.logLoss} ({t.past.lowerIsBetter})
            </span>
            <span className="mt-2 block font-mono text-[15px]">
              <b className="text-model">{event.logLossModel.toFixed(3)}</b> vs{" "}
              <b className="text-market">{event.logLossMarket.toFixed(3)}</b>
            </span>
            <span className={cn("mt-0.5 block text-[13px] font-bold", VERDICT_CLASS[verdict])}>
              {t.past.verdict[verdict]}
            </span>
          </div>
        </div>
        <div className="mt-4 space-y-1.5 border-t border-line pt-3">
          <p className="text-[13px] leading-normal text-ink2">{t.past.scored(fights, event.bouts.length)}</p>
          {!event.live && <BacktestNote />}
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3">
        {event.bouts.map((bout) => (
          <FightCard key={bout.id} bout={bout} past={bout} date={event.date} as="h2" />
        ))}
      </div>
    </main>
  );
}
