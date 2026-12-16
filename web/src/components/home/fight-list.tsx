"use client";

import { useState } from "react";
import { FightCard } from "@/components/home/fight-card";
import { useLocale } from "@/components/providers/locale-provider";
import { PillButton } from "@/components/ui/pill-button";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Card, Segment } from "@/lib/data";
import { shortDate, weekdayDate } from "@/lib/format";

type Tab = "all" | Segment;
const TABS: Tab[] = ["all", "main", "prelims"];

export function FightList({ card }: { card: Card }) {
  const { t, locale } = useLocale();
  const [tab, setTab] = useState<Tab>("all");
  const boutsIn = (which: Tab) => card.bouts.filter((b) => which === "all" || b.segment === which);

  return (
    <section id="card" className="mt-11 scroll-mt-6">
      <SectionHeading
        title={t.card.title}
        meta={t.card.meta(weekdayDate(card.date, locale).replace(",", ""), shortDate(card.updated, locale))}
      />

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div role="group" aria-label={t.card.filter} className="flex flex-wrap gap-2">
          {TABS.map((which) => (
            <PillButton key={which} on={tab === which} onClick={() => setTab(which)}>
              {t.card[which]} <span className="opacity-65">{boutsIn(which).length}</span>
            </PillButton>
          ))}
        </div>
        <div className="flex gap-4 text-[12.5px] font-bold text-ink2">
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="h-2 w-[18px] bg-model" /> {t.common.model}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="h-2 w-[18px] bg-market" /> {t.common.market}
          </span>
        </div>
      </div>

      <div className="mt-3.5 flex flex-col gap-3">
        {boutsIn(tab).map((bout) => (
          <FightCard key={bout.id} bout={bout} date={card.date} />
        ))}
      </div>
    </section>
  );
}
