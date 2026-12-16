"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AccuracyChart, type ChartMode } from "@/components/home/accuracy-chart";
import { useLocale } from "@/components/providers/locale-provider";
import { PillButton } from "@/components/ui/pill-button";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Accuracy } from "@/lib/data";
import { readAccuracy } from "@/lib/derive";
import { shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const SMALL_NUMBER = "mt-1.5 font-display text-[26px] leading-none tracking-[.01em]";

function TotalStat({
  label,
  right,
  total,
  className,
}: {
  label: string;
  right: number;
  total: number;
  className: string;
}) {
  return (
    <div>
      <dt className={cn("kicker", className)}>{label}</dt>
      <dd>
        <div className={cn("mt-1.5 font-display text-[42px] leading-none tracking-[.01em]", className)}>
          {((right / total) * 100).toFixed(1)}%
        </div>
        <div className="mt-1 text-[13px] font-semibold text-ink2">
          {right} / {total}
        </div>
      </dd>
    </div>
  );
}

function MiniBar({ pct, className }: { pct: number; className: string }) {
  return (
    <>
      <span aria-hidden="true" className="block h-[9px] overflow-hidden rounded-pill bg-track">
        <span className={cn("block h-full rounded-pill", className)} style={{ width: `${pct}%` }} />
      </span>
      <span className="font-mono text-[11.5px]">{pct.toFixed(1)}%</span>
    </>
  );
}

export function AccuracySection({ accuracy }: { accuracy: Accuracy }) {
  const { t, locale } = useLocale();
  const [mode, setMode] = useState<ChartMode>("running");
  const { points, total, cardsWon } = readAccuracy(accuracy.cards);

  return (
    <section className="mt-12">
      <SectionHeading title={t.accuracy.title} meta={t.accuracy.meta(points.length)} />

      <div className="mt-3.5 grid gap-4 desk:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="glass min-w-0 rounded-card px-4 pt-5 pb-4 desk:px-[22px]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="kicker">{mode === "running" ? t.accuracy.runningTitle : t.accuracy.perCardTitle}</h3>
            <div role="group" aria-label={t.accuracy.view} className="inline-flex gap-1.5">
              <PillButton small on={mode === "running"} onClick={() => setMode("running")}>
                {t.accuracy.running}
              </PillButton>
              <PillButton small on={mode === "perCard"} onClick={() => setMode("perCard")}>
                {t.accuracy.perCard}
              </PillButton>
            </div>
          </div>
          <AccuracyChart points={points} mode={mode} />
          <p className="mt-1.5 text-[12.5px] font-semibold text-ink2">
            {mode === "running"
              ? t.accuracy.runningNote(shortDate(points[0].date, locale))
              : t.accuracy.perCardNote(cardsWon, points.length)}
          </p>
          {accuracy.backtest && (
            <p className="mt-2.5 border-t border-line pt-2.5 text-[12.5px] leading-normal text-ink2">
              <b>{t.accuracy.backtestTitle}</b> {t.accuracy.backtestNote}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <dl className="glass grid grid-cols-2 gap-3.5 rounded-card px-5 py-[18px]">
            <TotalStat label={t.common.model} right={total.model} total={total.fights} className="text-model" />
            <TotalStat label={t.common.market} right={total.market} total={total.fights} className="text-market" />
            <div>
              <dt className="kicker text-ink2">{t.accuracy.upsets}</dt>
              <dd className={cn(SMALL_NUMBER, "text-upset")}>
                {accuracy.upsetPicks.hit} / {accuracy.upsetPicks.total}
              </dd>
            </div>
            <div>
              <dt className="kicker text-ink2">{t.accuracy.cardsWon}</dt>
              <dd className={SMALL_NUMBER}>
                {cardsWon} / {points.length}
              </dd>
            </div>
          </dl>

          <div className="glass flex-1 rounded-card px-5 py-[18px]">
            <h3 className="kicker text-ink2">{t.accuracy.bySeason}</h3>
            <table className="mt-2.5 w-full table-fixed border-separate border-spacing-y-1 text-left text-[13.5px]">
              <thead>
                <tr className="kicker text-[10px]">
                  <th scope="col" className="w-14">
                    <span className="sr-only">{t.accuracy.season}</span>
                  </th>
                  <th scope="col" className="pr-3 text-model">
                    {t.common.model}
                  </th>
                  <th scope="col" className="pr-3 text-market">
                    {t.common.market}
                  </th>
                  <th scope="col" className="w-8 text-right text-ink2 normal-case">
                    n
                  </th>
                </tr>
              </thead>
              <tbody>
                {accuracy.seasons.map((s) => (
                  <tr key={s.year}>
                    <th scope="row" className="font-mono font-bold">
                      {s.year}
                    </th>
                    <td className="pr-3">
                      <MiniBar pct={s.modelPct} className="bg-model" />
                    </td>
                    <td className="pr-3">
                      <MiniBar pct={s.marketPct} className="bg-market" />
                    </td>
                    <td className="text-right font-mono text-[11.5px] text-ink2">{s.n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <Link
        href="/past"
        className="ui-label mt-4 inline-flex h-11 items-center gap-1.5 rounded-pill bg-accent pr-3.5 pl-5 text-sm text-accent-ink"
      >
        {t.accuracy.seeCards} <ChevronRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}
