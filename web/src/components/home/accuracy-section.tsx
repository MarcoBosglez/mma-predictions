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
import { shortDate, thousands } from "@/lib/format";

function TotalStat({ label, right, total }: { label: string; right: number; total: number }) {
  return (
    <div>
      <dt className="kicker text-ink2">{label}</dt>
      <dd>
        <div className="mt-1.5 font-display text-[42px] leading-none tracking-[.01em] text-model">
          {((right / total) * 100).toFixed(1)}%
        </div>
        <div className="mt-1 text-[13px] font-semibold text-ink2">
          {thousands(right)} / {thousands(total)}
        </div>
      </dd>
    </div>
  );
}

// How often the picks at each level of confidence won.
function SureTable({ bands }: { bands: Accuracy["bands"] }) {
  const { t } = useLocale();
  return (
    <div className="glass flex-1 rounded-card px-5 py-[18px]">
      <h3 className="kicker text-ink2">{t.accuracy.bySure}</h3>
      <table className="mt-3 w-full table-fixed border-separate border-spacing-y-1.5 text-left text-[13.5px]">
        <thead>
          <tr className="kicker text-[10px] text-ink2">
            <th scope="col">{t.accuracy.chance}</th>
            <th scope="col" className="w-[52px] text-right">
              {t.accuracy.right}
            </th>
            <th scope="col" className="w-[56px] text-right">
              {t.accuracy.fights}
            </th>
          </tr>
        </thead>
        <tbody>
          {bands.map(({ from, to, right, fights }) => {
            const pct = (right / fights) * 100;
            return (
              <tr key={from}>
                <th scope="row" className="flex items-center gap-3 font-mono font-bold whitespace-nowrap">
                  {from}–{to}%
                  <span aria-hidden="true" className="block h-[9px] flex-1 overflow-hidden rounded-pill bg-track">
                    <span className="block h-full rounded-pill bg-model" style={{ width: `${pct}%` }} />
                  </span>
                </th>
                <td className="text-right font-mono font-bold">{pct.toFixed(0)}%</td>
                <td className="text-right font-mono text-[11.5px] text-ink2">{fights}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-2 text-[12.5px] leading-normal text-ink2">{t.accuracy.sureNote}</p>
    </div>
  );
}

export function AccuracySection({ accuracy }: { accuracy: Accuracy }) {
  const { t, locale } = useLocale();
  const [mode, setMode] = useState<ChartMode>("running");
  const { points, total } = readAccuracy(accuracy.cards);
  const { tested, seasons, bands } = accuracy;

  return (
    <section className="mt-12">
      <SectionHeading title={t.accuracy.title} meta={t.accuracy.meta(thousands(tested.n), seasons[0].year)} />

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
              : t.accuracy.perCardNote}{" "}
            {t.accuracy.guessNote}
          </p>
          {accuracy.backtest && (
            <p className="mt-2.5 border-t border-line pt-2.5 text-[12.5px] leading-normal text-ink2">
              <b>{t.accuracy.backtestTitle}</b> {t.accuracy.backtestNote}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <dl className="glass grid grid-cols-2 gap-3.5 rounded-card px-5 py-[18px]">
            <TotalStat label={t.accuracy.recent(points.length)} right={total.right} total={total.fights} />
            <TotalStat label={t.accuracy.since(seasons[0].year)} right={tested.right} total={tested.n} />
          </dl>
          <SureTable bands={bands} />
        </div>
      </div>

      <dl className="glass mt-4 grid grid-cols-2 gap-x-3.5 gap-y-4 rounded-card px-5 py-[18px] tablet:grid-cols-[repeat(auto-fit,minmax(120px,1fr))]">
        {seasons.map(({ year, modelPct, n }) => (
          <div key={year}>
            <dt className="kicker text-ink2">{t.accuracy.season(year)}</dt>
            <dd className="mt-1.5 flex items-baseline gap-2">
              <span className="font-display text-[26px] leading-none tracking-[.01em]">{modelPct.toFixed(1)}%</span>
              <span className="text-[13px] font-semibold text-ink2">{t.past.fights(n)}</span>
            </dd>
          </div>
        ))}
      </dl>

      <Link
        href="/past"
        className="ui-label mt-4 inline-flex h-11 items-center gap-1.5 rounded-pill bg-accent pr-3.5 pl-5 text-sm text-accent-ink"
      >
        {t.accuracy.seeCards} <ChevronRight size={18} aria-hidden="true" />
      </Link>
    </section>
  );
}
