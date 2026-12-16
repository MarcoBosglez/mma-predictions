"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import type { AccuracyRow, Verdict } from "@/lib/derive";
import { shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export type ChartMode = "running" | "perCard";

const HEIGHT = 250;
const TOP = 20;
const BOTTOM = 220;

type Axis = { min: number; max: number; ticks: number[] };

// Bars are read by length, so theirs starts at 0.
const BAR_AXIS: Axis = { min: 0, max: 100, ticks: [0, 25, 50, 75, 100] };

// Running totals stay close together, so they get a 40–80% axis, wider
// only if a line needs it: the first cards can land anywhere.
function runningAxis(points: AccuracyRow[]): Axis {
  const values = points.flatMap((p) => [p.modelRunning, p.marketRunning]);
  const min = Math.min(40, Math.floor(Math.min(...values) / 10) * 10);
  const max = Math.max(80, Math.ceil(Math.max(...values) / 10) * 10);
  return { min, max, ticks: Array.from({ length: (max - min) / 10 + 1 }, (_, i) => min + i * 10) };
}

// Blue = the model won the night, orange = the market did. The letter
// says the same without color.
const NIGHT: Record<Verdict, { fill: string; letter: string }> = {
  model: { fill: "var(--win)", letter: "W" },
  market: { fill: "var(--loss)", letter: "L" },
  even: { fill: "var(--ink2)", letter: "=" },
};

// The chart is drawn at its real pixel width, so text stays the same
// size on a phone instead of shrinking with the drawing.
function useWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(260, entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

// The model line has dots and the market line doesn't, so the legend
// tells them apart without color too.
function LegendKey({ color, dotted, line }: { color: string; dotted: boolean; line: boolean }) {
  return (
    <svg width="18" height="8">
      {line ? <path d="M0 4h18" stroke={color} strokeWidth="3" /> : <rect width="18" height="8" rx="2" fill={color} />}
      {line && dotted && <circle cx="9" cy="4" r="4" fill={color} />}
    </svg>
  );
}

export function AccuracyChart({ points, mode }: { points: AccuracyRow[]; mode: ChartMode }) {
  const { t, locale } = useLocale();
  const [ref, width] = useWidth(640);
  const [hovered, setHovered] = useState<number | null>(null);

  const running = mode === "running";
  const axis = running ? runningAxis(points) : BAR_AXIS;
  const roomy = width >= 520;

  // Running lines need space on the right for their end labels.
  const plotLeft = 40;
  const plotRight = width - (running ? (roomy ? 104 : 52) : 4);
  const inset = running ? 10 : (plotRight - plotLeft) / points.length / 2;
  const step = (plotRight - plotLeft - inset * 2) / Math.max(1, points.length - 1);
  const x = (i: number) => plotLeft + inset + i * step;
  const y = (pct: number) => BOTTOM - ((pct - axis.min) / (axis.max - axis.min)) * (BOTTOM - TOP);

  const line = (key: "modelRunning" | "marketRunning") =>
    points.map((p, i) => `${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");

  // Date labels are about 40px wide; skip some when the cards are closer
  // than that, always keeping the latest.
  const labelEvery = Math.ceil(44 / step);

  const last = points[points.length - 1];
  const endX = x(points.length - 1) + 10;
  let modelEnd = y(last.modelRunning);
  let marketEnd = y(last.marketRunning);
  // Push the two end labels apart if they would overlap.
  const push = 14 - Math.abs(modelEnd - marketEnd);
  if (push > 0) {
    const dir = modelEnd > marketEnd ? 1 : -1;
    modelEnd += (dir * push) / 2;
    marketEnd -= (dir * push) / 2;
  }

  const barWidth = Math.min(16, step / 2 - 2);
  const shown = (p: AccuracyRow) =>
    running ? { model: p.modelRunning, market: p.marketRunning } : { model: p.modelPct, market: p.marketPct };
  const active = hovered === null ? null : points[hovered];

  return (
    <div ref={ref} className="relative mt-3">
      <div aria-hidden="true" className="flex gap-4 text-[12.5px] font-bold text-ink2">
        <span className="inline-flex items-center gap-1.5">
          <LegendKey color="var(--model)" line={running} dotted />
          {t.common.model}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <LegendKey color="var(--market)" line={running} dotted={false} />
          {t.common.market}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        aria-hidden="true"
        className="mt-1.5 block h-[250px] w-full overflow-visible font-mono"
        onPointerLeave={() => setHovered(null)}
      >
        {axis.ticks.map((tick) => (
          <g key={tick}>
            <line x1={plotLeft} x2={plotRight} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
            <text x={plotLeft - 8} y={y(tick) + 4} textAnchor="end" fontSize="11" fill="var(--ink2)">
              {tick}%
            </text>
          </g>
        ))}

        {running ? (
          <>
            {hovered !== null && (
              <line x1={x(hovered)} x2={x(hovered)} y1={TOP} y2={BOTTOM} stroke="var(--ink2)" opacity=".5" />
            )}
            <g fill="none" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
              <polyline points={line("marketRunning")} stroke="var(--market)" />
              <polyline points={line("modelRunning")} stroke="var(--model)" />
            </g>
            {points.map((p, i) => (
              <circle key={p.id} cx={x(i)} cy={y(p.modelRunning)} r="4" fill="var(--model)" />
            ))}
            <g fontSize="12" fontWeight="700">
              <text x={endX} y={modelEnd + 4} fill="var(--model)">
                {roomy && `${t.common.model} `}
                {last.modelRunning.toFixed(1)}%
              </text>
              <text x={endX} y={marketEnd + 4} fill="var(--market)">
                {roomy && `${t.common.market} `}
                {last.marketRunning.toFixed(1)}%
              </text>
            </g>
          </>
        ) : (
          points.map((p, i) => (
            <g key={p.id} opacity={hovered === null || hovered === i ? 1 : 0.55}>
              <rect
                x={x(i) - barWidth - 1}
                y={y(p.modelPct)}
                width={barWidth}
                height={BOTTOM - y(p.modelPct)}
                rx="3"
                fill="var(--model)"
              />
              <rect
                x={x(i) + 1}
                y={y(p.marketPct)}
                width={barWidth}
                height={BOTTOM - y(p.marketPct)}
                rx="3"
                fill="var(--market)"
              />
              <circle cx={x(i)} cy="7" r="7" fill={NIGHT[p.winner].fill} />
              <text x={x(i)} y="10.2" textAnchor="middle" fontSize="9" fontWeight="700" fill="var(--dot-ink)">
                {NIGHT[p.winner].letter}
              </text>
            </g>
          ))
        )}

        {points.map((p, i) => (
          <g key={p.id}>
            {(points.length - 1 - i) % labelEvery === 0 && (
              <text x={x(i)} y="244" textAnchor="middle" fontSize="10.5" fill="var(--ink2)">
                {shortDate(p.date, locale)}
              </text>
            )}
            <rect
              x={x(i) - step / 2}
              y="0"
              width={step}
              height={HEIGHT}
              fill="transparent"
              onPointerEnter={() => setHovered(i)}
            />
          </g>
        ))}
      </svg>

      {active && hovered !== null && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-8 z-10 rounded-panel border border-line bg-bg px-3 py-2 text-xs whitespace-nowrap shadow-lg"
          // Opens toward the side with more room.
          style={x(hovered) < width / 2 ? { left: x(hovered) + 14 } : { right: width - x(hovered) + 14 }}
        >
          <div className="font-mono text-ink2">{shortDate(active.date, locale)}</div>
          {(["model", "market"] as const).map((who) => (
            <div key={who} className="mt-1 flex items-center gap-2">
              <i className={cn("size-2 rounded-pill", who === "model" ? "bg-model" : "bg-market")} />
              <span>{t.common[who]}</span>
              <b className="ml-auto pl-3 font-mono">{shown(active)[who].toFixed(1)}%</b>
              {!running && (
                <span className="font-mono text-ink2">
                  {active[who]}/{active.fights}
                </span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* The same numbers for screen readers. */}
      <div className="sr-only">
        <table>
          <caption>{running ? t.accuracy.runningTitle : t.accuracy.perCardTitle}</caption>
          <thead>
            <tr>
              <th scope="col">{t.accuracy.cardColumn}</th>
              <th scope="col">{t.common.model}</th>
              <th scope="col">{t.common.market}</th>
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.id}>
                <th scope="row">{shortDate(p.date, locale)}</th>
                <td>{shown(p).model.toFixed(1)}%</td>
                <td>{shown(p).market.toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
