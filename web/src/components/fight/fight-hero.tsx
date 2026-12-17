"use client";

import { corner } from "@/components/fight/fight-card";
import { FighterPanel } from "@/components/fight/fighter-panel";
import { PickSummary } from "@/components/fight/pick-summary";
import { useLocale } from "@/components/providers/locale-provider";
import type { Bout, PastBout } from "@/lib/data";

// Two fighters face to face with the pick between them: the home page's main event, and the top
// of every fight's own page.
export function FightHero({
  bout,
  past,
  kicker,
  children,
}: {
  bout: Bout;
  past?: PastBout; // once it's over
  kicker: string;
  children?: React.ReactNode; // under the fighters
}) {
  const { t } = useLocale();
  const names = { red: bout.red.lastName, blue: bout.blue.lastName };
  const panel = "h-[270px] rounded-card border border-line tablet:h-[410px]";

  return (
    <section aria-labelledby="fight" className="@container mt-[34px]">
      <p className="kicker text-center text-accent">{kicker}</p>
      <h1
        id="fight"
        className="mt-3 text-center font-display leading-[.95] tracking-[.005em] text-balance uppercase"
        // Sized by name length, so both names stay on one line.
        style={{ fontSize: `clamp(28px, ${174 / (names.red.length + names.blue.length)}cqw, 92px)` }}
      >
        {names.red} <span className="align-[.5em] text-[.42em] text-model">{t.hero.versus}</span> {names.blue}
      </h1>

      {/* Phones: the two fighters share the first row and the pick goes under them. */}
      <div className="mt-5 grid grid-cols-2 items-center gap-3 desk:grid-cols-[300px_minmax(0,1fr)_300px] desk:gap-8">
        <FighterPanel {...corner("red", bout, past)} as="p" large className={panel} />
        <div className="order-last col-span-2 mt-3 desk:order-none desk:col-span-1 desk:mt-0">
          <PickSummary bout={bout} past={past} large />
        </div>
        <FighterPanel {...corner("blue", bout, past)} as="p" large className={panel} />
      </div>

      {children && <div className="mt-[18px] flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5">{children}</div>}
    </section>
  );
}
