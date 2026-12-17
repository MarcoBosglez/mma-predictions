"use client";

import { FightHero } from "@/components/fight/fight-hero";
import { useLocale } from "@/components/providers/locale-provider";
import { DetailsLink } from "@/components/ui/details-link";
import type { Card } from "@/lib/data";
import { weekdayDate } from "@/lib/format";

export function MainEvent({ card }: { card: Card }) {
  const { t, locale } = useLocale();
  const bout = card.bouts.find((b) => b.position === "main-event") ?? card.bouts[0];
  const past = card.results?.[bout.id];
  const date = weekdayDate(card.date, locale);

  return (
    <FightHero bout={bout} past={past} kicker={past ? t.hero.overKicker(date) : t.hero.kicker(date)}>
      <span className="text-[14.5px] text-ink2">{t.hero.fights(card.bouts.length)}</span>
      <DetailsLink bout={bout} />
    </FightHero>
  );
}
