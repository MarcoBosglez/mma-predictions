"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";
import { Avatar } from "@/components/ui/avatar";
import { ResultBadge } from "@/components/ui/result-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Card, PastEvent, PastFighter } from "@/lib/data";
import { readBout, readPastBout, scoreCard, summarize } from "@/lib/derive";
import { shortDate } from "@/lib/format";
import { cn } from "@/lib/utils";

const FIGHTS_SHOWN = 5;

type Fight = {
  id: string;
  red: PastFighter;
  blue: PastFighter;
  modelRed?: number;
  marketRed?: number;
  right?: boolean; // last card only
};

// One line per fight: who the model picks, over whom, and how sure it is.
function PickRow({ fight }: { fight: Fight }) {
  const { t } = useLocale();
  const { model } = readBout(fight);
  const pick = model && fight[model.side];
  const other = model?.side === "red" ? fight.blue : fight.red;
  return (
    <li className="flex items-center gap-3 border-t border-line py-2 first:border-t-0">
      <Avatar fighter={pick ?? fight.red} picked={pick !== null} className="size-9" />
      <span className="min-w-0 flex-1 text-sm leading-snug">
        {pick ? (
          <>
            <b>{pick.lastName}</b> <span className="text-ink2">{t.compare.over(other.lastName)}</span>
          </>
        ) : (
          <span className="text-ink2">{t.compare.noPick(fight.red.lastName, fight.blue.lastName)}</span>
        )}
      </span>
      {model && <span className="font-mono text-[13px] font-bold text-model">{model.pct}%</span>}
      {fight.right !== undefined && <ResultBadge right={fight.right} />}
    </li>
  );
}

function Panel({
  label,
  series,
  title,
  when,
  stats,
  fights,
  href,
}: {
  label: string;
  series?: string;
  title: string;
  when: string;
  stats: { label: string; value: string; className?: string }[];
  fights: Fight[];
  href: string;
}) {
  const { t } = useLocale();
  return (
    <article className="glass flex min-w-0 flex-col rounded-card px-4 pt-[18px] pb-3 desk:px-[22px]">
      <h3 className="kicker text-model">{label}</h3>
      <p className="mt-1.5 font-display text-[25px] leading-[1.1] tracking-[.01em] uppercase">{title}</p>
      <p className="mt-1 text-[13px] font-semibold text-ink2">
        {series && <>{series} · </>}
        {when}
      </p>
      <dl className="mt-3.5 grid grid-cols-3 gap-3">
        {stats.map((stat) => (
          <div key={stat.label} className="flex flex-col-reverse justify-end">
            <dt className="mt-1 text-xs leading-tight font-semibold text-ink2">{stat.label}</dt>
            <dd className={cn("font-display text-[26px] leading-none tracking-[.01em]", stat.className)}>{stat.value}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-3 border-t border-line pt-1">
        {fights.slice(0, FIGHTS_SHOWN).map((fight) => (
          <PickRow key={fight.id} fight={fight} />
        ))}
      </ul>
      <Link
        href={href}
        className="ui-label mt-auto inline-flex items-center gap-1 self-start rounded-pill pt-2 pb-1 text-sm text-model hover:text-ink"
      >
        {t.compare.seeAll(fights.length)} <ChevronRight size={16} aria-hidden="true" />
      </Link>
    </article>
  );
}

// The same three numbers and the top fights of both cards, side by side.
export function CardCompare({ last, next }: { last: PastEvent; next: Card }) {
  const { t, locale } = useLocale();
  const score = scoreCard(last.bouts);
  const before = summarize(last.bouts);
  const now = summarize(next.bouts);
  const shared = ({ averagePct, against }: ReturnType<typeof summarize>) => [
    { label: t.compare.average, value: `${averagePct}%` },
    { label: t.compare.against, value: String(against) },
  ];

  return (
    <section className="mt-11">
      <SectionHeading title={t.compare.title} meta={t.compare.meta(FIGHTS_SHOWN)} />
      <div className="mt-3.5 grid gap-3 desk:grid-cols-2 desk:gap-4">
        <Panel
          label={t.compare.last}
          series={last.series}
          title={last.title}
          when={`${shortDate(last.date, locale)}${last.live ? "" : ` · ${t.past.backtest}`}`}
          stats={[
            { label: t.compare.right, value: `${score.model}/${score.fights}`, className: "text-model" },
            ...shared(before),
          ]}
          fights={last.bouts.map((bout) => {
            const { model, winner, scored } = readPastBout(bout);
            return { ...bout, right: scored ? model?.side === winner : undefined };
          })}
          href={`/past/${last.id}`}
        />
        <Panel
          label={t.compare.next}
          series={next.series}
          title={next.title}
          when={shortDate(next.date, locale)}
          stats={[
            { label: t.compare.picks, value: `${now.picks}/${next.bouts.length}`, className: "text-model" },
            ...shared(now),
          ]}
          fights={next.bouts}
          href="#card"
        />
      </div>
    </section>
  );
}
