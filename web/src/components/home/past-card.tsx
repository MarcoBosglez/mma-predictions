"use client";

import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";
import type { PastEvent } from "@/lib/data";
import { lastName, readPastEvent } from "@/lib/derive";
import { weekdayDate } from "@/lib/format";
import { cn } from "@/lib/utils";

// Seven columns on desktop. Below `desk` each bout is a small block:
// position and method, the result, then one line each for model and
// market.
const COLUMNS =
  "desk:grid-cols-[78px_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)_146px_64px_64px] desk:gap-x-3.5";

const VERDICT_CLASS = { model: "text-win", market: "text-loss", even: "text-ink2" };

function Result({ won }: { won: boolean }) {
  const { t } = useLocale();
  return (
    <span
      className={cn(
        "inline-flex h-6 min-w-[34px] items-center justify-center rounded-pill px-2 font-mono text-xs font-bold",
        won ? "bg-win/18 text-win" : "bg-loss/16 text-loss",
      )}
    >
      <span aria-hidden="true">{won ? "W" : "L"}</span>
      <span className="sr-only">{won ? t.past.won : t.past.lost}</span>
    </span>
  );
}

function Score({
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
    <span className="order-2 block desk:order-none">
      <span className={cn("kicker block", className)}>{label}</span>
      <span className="mt-1.5 block font-display text-[26px] leading-none tracking-[.01em]">
        {right}/{total}
      </span>
    </span>
  );
}

// Who a side picked and at what %. The label only shows when the table
// is stacked, where there is no header row.
function Pick({ label, name, pct, className }: { label: string; name: string; pct: number; className: string }) {
  return (
    <>
      <span aria-hidden="true" className={cn("kicker mr-2 inline-block w-[68px] desk:hidden", className)}>
        {label}
      </span>
      {lastName(name)} <span className={cn("font-mono text-xs", className)}>{pct}%</span>
    </>
  );
}

export function PastCard({ event, defaultOpen }: { event: PastEvent; defaultOpen: boolean }) {
  const { t, locale } = useLocale();
  const [open, setOpen] = useState(defaultOpen);
  const tableId = useId();
  const { bouts, modelRight, marketRight, verdict } = readPastEvent(event);
  const positions = [t.past.main, t.past.coMain];

  return (
    <article className="glass overflow-hidden rounded-card">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={tableId}
          onClick={() => setOpen(!open)}
          className="grid w-full grid-cols-[auto_auto_1fr_18px] items-center gap-x-5 gap-y-3 rounded-card px-4 py-[18px] text-left transition-colors hover:bg-panel focus-visible:-outline-offset-4 desk:grid-cols-[110px_minmax(0,1fr)_90px_90px_210px_18px] desk:gap-[18px] desk:px-[22px]"
        >
          <span className="col-span-3 flex items-baseline gap-3 desk:col-span-1 desk:block">
            <span className="kicker block text-ink2">{weekdayDate(event.date, locale).replace(",", "")}</span>
            <span className="block text-xs text-ink2 desk:mt-1">
              {t.past.fights(bouts.length)}
              {!event.live && <> · {t.past.backtest}</>}
            </span>
          </span>
          <span className="order-1 col-span-4 min-w-0 desk:order-none desk:col-span-1">
            <span className="block font-display text-[25px] leading-[1.1] tracking-[.01em] uppercase desk:truncate">
              {event.title}
            </span>
            <span aria-hidden="true" className="mt-2 flex flex-wrap gap-1">
              {bouts.map(({ bout, model }) => (
                <span
                  key={bout.winner}
                  title={`${bout.winner} ${t.past.def} ${bout.loser}`}
                  className={cn(
                    "inline-flex size-4 items-center justify-center rounded-pill font-mono text-[9px] font-bold text-dot-ink",
                    model.won ? "bg-win" : "bg-loss",
                  )}
                >
                  {model.won ? "W" : "L"}
                </span>
              ))}
            </span>
          </span>
          <Score label={t.common.model} right={modelRight} total={bouts.length} className="text-model" />
          <Score label={t.common.market} right={marketRight} total={bouts.length} className="text-market" />
          <span className="order-2 col-span-2 text-[12.5px] leading-[1.6] font-semibold text-ink2 desk:order-none desk:col-span-1">
            {t.past.logLoss} <span className="font-mono">{event.logLossModel.toFixed(3)}</span> vs{" "}
            <span className="font-mono">{event.logLossMarket.toFixed(3)}</span>
            <span className={cn("block font-bold", VERDICT_CLASS[verdict])}>{t.past.verdict[verdict]}</span>
          </span>
          <ChevronRight
            size={18}
            aria-hidden="true"
            className={cn("text-ink2 transition-transform", open && "rotate-90")}
          />
        </button>
      </h3>

      <div id={tableId} hidden={!open}>
        {/* Explicit roles: table elements laid out as a grid lose their
            built-in ones in some browsers. */}
        <div role="table" aria-label={event.title}>
          <div
            role="row"
            className={cn(
              "kicker sr-only text-[11px] text-ink2 desk:not-sr-only desk:grid desk:items-center desk:border-y desk:border-line desk:px-[22px] desk:py-[11px]",
              COLUMNS,
            )}
          >
            <span role="columnheader">{t.past.bout}</span>
            <span role="columnheader">{t.past.result}</span>
            <span role="columnheader">{t.past.modelPick}</span>
            <span role="columnheader">{t.past.marketPick}</span>
            <span role="columnheader">{t.past.method}</span>
            <span role="columnheader">{t.common.model}</span>
            <span role="columnheader">{t.common.market}</span>
          </div>
          {bouts.map(({ bout, model, market }) => (
            <div
              role="row"
              key={bout.winner}
              className={cn(
                "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 border-t border-line px-4 py-3 text-sm odd:bg-row-alt desk:px-[22px] desk:py-[11px] desk:nth-2:border-t-0",
                COLUMNS,
              )}
            >
              <span role="cell" className="kicker text-[10.5px] text-ink2">
                {positions[bout.order] ?? `#${bout.order + 1}`}
              </span>
              <span role="cell" className="order-1 col-span-3 min-w-0 desk:order-none desk:col-span-1">
                <b>{bout.winner}</b>{" "}
                <span className="text-ink2">
                  {t.past.def} {bout.loser}
                </span>
              </span>
              <span role="cell" className="order-2 col-span-2 min-w-0 truncate desk:order-none desk:col-span-1">
                <Pick label={t.common.model} name={model.pick} pct={model.pct} className="text-model" />
              </span>
              <span role="cell" className="order-4 col-span-2 min-w-0 truncate desk:order-none desk:col-span-1">
                <Pick label={t.common.market} name={market.pick} pct={market.pct} className="text-market" />
              </span>
              <span role="cell" className="col-span-2 text-right font-mono text-xs desk:col-span-1 desk:text-left">
                {t.method[bout.method]} · R{bout.round}
              </span>
              <span role="cell" className="order-3 justify-self-end desk:order-none desk:justify-self-start">
                <Result won={model.won} />
              </span>
              <span role="cell" className="order-5 justify-self-end desk:order-none desk:justify-self-start">
                <Result won={market.won} />
              </span>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
