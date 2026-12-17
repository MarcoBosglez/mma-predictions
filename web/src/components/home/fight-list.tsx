"use client";

import { useState } from "react";
import { FightCard } from "@/components/fight/fight-card";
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
        title={card.results ? t.card.overTitle : t.card.title}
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
        <p className="text-[12.5px] text-ink2">{t.card.oddsHint}</p>
      </div>

      <div className="mt-3.5 flex flex-col gap-3">
        {boutsIn(tab).map((bout) => (
          <FightCard key={bout.id} bout={bout} past={card.results?.[bout.id]} date={card.date} />
        ))}
      </div>
    </section>
  );
}
