"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { FightHero } from "@/components/fight/fight-hero";
import { FightStats, TaleOfTheTape } from "@/components/fight/fight-stats";
import { LastFightsSection } from "@/components/fight/last-fights";
import { BacktestNote } from "@/components/past/score";
import { useLocale } from "@/components/providers/locale-provider";
import { PickRow } from "@/components/ui/pick-row";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Fight } from "@/lib/data";
import { isCoinFlip, readBout, readMethods, readPastBout, type Side } from "@/lib/derive";
import { weekdayDate } from "@/lib/format";
import type { Dictionary } from "@/lib/i18n/dictionaries";

const otherSide = (side: Side): Side => (side === "red" ? "blue" : "red");

// The result, once there is one, and the prediction, in full sentences.
function summarize({ bout, past }: Fight, t: Dictionary) {
  const { model, market } = readBout(bout);
  const methods = readMethods(bout);
  const winner = past && readPastBout(past.bout).winner;
  const out: string[] = [];

  if (past && winner) {
    const { method, round, time } = past.bout;
    const finished = method === "ko" || method === "sub" || method === "dq";
    const by = method === "other" ? undefined : t.fight.by[method];
    out.push(t.fight.won(bout[winner].name, bout[otherSide(winner)].name, by, finished ? { round, time } : undefined));
  } else if (past) {
    out.push(t.fight.noWinner(past.bout.result === "draw" ? t.past.draw : t.past.noContest));
  }

  if (model) {
    const pick = bout[model.side].name;
    out.push(
      past
        ? t.fight.chancePast(pick, model.pct, winner ? winner === model.side : undefined)
        : t.fight.chance(pick, bout[otherSide(model.side)].name, model.pct),
    );
    if (isCoinFlip(bout)) out.push(t.fight.close);
  } else {
    out.push(t.fight.noPick);
  }

  if (methods) {
    const { side, method, pct } = methods.likeliest;
    out.push(t.fight.ending(bout[side].lastName, t.methods.by[method], pct, methods.decision));
  }
  if (market) {
    const agrees = model ? model.side === market.side : undefined;
    out.push(t.fight.market(bout[market.side].lastName, market.pct, agrees, Boolean(past)));
  } else if (!past) {
    out.push(t.fight.noMarket);
  }
  if (model && bout.debuts.length > 0) out.push(t.fight.debut(bout.debuts, Boolean(past)));
  return out.join(" ");
}

export function FightPage({ fight }: { fight: Fight }) {
  const { t, locale } = useLocale();
  const { bout, tape, event, past, others } = fight;
  const names = { red: bout.red.lastName, blue: bout.blue.lastName };

  const eventName = event.series ?? event.title;
  const when = `${weekdayDate(event.date, locale)} ${event.date.slice(0, 4)}`;
  const kicker = [past ? t.fight.pastKicker : t.fight.kicker, eventName, when].join(" · ");

  return (
    <main className="pt-8">
      <Link
        href={event.href}
        className="ui-label inline-flex items-center gap-1 rounded-pill text-sm text-ink2 hover:text-ink"
      >
        <ChevronLeft size={18} aria-hidden="true" /> {past ? event.title : t.fight.next}
      </Link>

      <FightHero bout={bout} kicker={kicker} past={past?.bout} />

      <div className="mt-8 grid items-start gap-4 desk:grid-cols-2">
        <div className="grid gap-4">
          <section className="glass rounded-card px-5 py-[18px] desk:px-6">
            <h2 className="text-[19px] leading-snug font-bold text-balance">
              {(past ? t.fight.pastQuestion : t.fight.question)(names.red, names.blue)}
            </h2>
            <p className="mt-2.5 text-[15.5px] leading-relaxed">{summarize(fight, t)}</p>
            {past && !past.live && <BacktestNote className="mt-3" />}
          </section>
          <TaleOfTheTape tape={tape} names={names} />
        </div>
        <FightStats tape={tape} names={names} />
      </div>

      <LastFightsSection bout={bout} past={past !== undefined} />

      {others.length > 0 && (
        <section className="mt-10">
          <SectionHeading title={t.fight.others} meta={eventName} />
          <ul className="glass mt-3.5 rounded-card px-4 py-1.5 desk:grid desk:grid-cols-2 desk:gap-x-10 desk:px-6 desk:[&>li:nth-child(2)]:border-t-0">
            {others.map((other) => (
              <PickRow key={other.id} fight={other} />
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
