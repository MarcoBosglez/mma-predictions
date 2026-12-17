"use client";

import { useLocale } from "@/components/providers/locale-provider";
import type { Fight, StatName, Tape } from "@/lib/data";
import type { Side } from "@/lib/derive";
import { height, reach } from "@/lib/format";
import { cn } from "@/lib/utils";

type Names = Record<Side, string>;
type Props = { tape: Fight["tape"]; names: Names };

const NONE = "–";
const VALUE = "font-display text-[21px] leading-none tracking-[.01em]";

// A table with red's numbers on the left and blue's on the right.
function Panel({
  title,
  meta,
  names,
  note,
  children,
}: {
  title: string;
  meta?: string;
  names: Names;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="glass min-w-0 rounded-card px-4 py-[18px] desk:px-6">
      <h2 className="font-display text-[24px] leading-tight tracking-[.01em] uppercase">{title}</h2>
      {meta && <p className="text-[13px] font-semibold text-ink2">{meta}</p>}
      <table className="mt-3 w-full table-fixed text-center">
        <thead>
          <tr className="kicker text-ink2">
            <th scope="col" className="w-[30%] pb-2 text-left">
              {names.red}
            </th>
            <th scope="col">
              <span className="sr-only">{title}</span>
            </th>
            <th scope="col" className="w-[30%] pb-2 text-right">
              {names.blue}
            </th>
          </tr>
        </thead>
        {children}
      </table>
      {note && <p className="border-t border-line pt-3 text-[12.5px] leading-normal text-ink2">{note}</p>}
    </section>
  );
}

export function TaleOfTheTape({ tape, names }: Props) {
  const { t, locale } = useLocale();
  const read = (one: Tape) => ({
    record: one.record,
    ufcRecord: one.ufcRecord,
    age: one.age,
    height: one.heightCm && height(one.heightCm, locale),
    reach: one.reachCm && reach(one.reachCm, locale),
    stance: one.stance && (t.fight.stances[one.stance] ?? one.stance),
  });
  const red = read(tape.red);
  const blue = read(tape.blue);
  const rows = (Object.keys(red) as (keyof typeof red)[]).filter((key) => red[key] || blue[key]);

  return (
    <Panel title={t.fight.tape} names={names}>
      <tbody>
        {rows.map((key) => (
          <tr key={key} className="border-t border-line">
            <td className={cn(VALUE, "py-3 text-left")}>{red[key] ?? NONE}</td>
            <th scope="row" className="kicker py-3 text-ink2">
              {t.fight.tapeRows[key]}
            </th>
            <td className={cn(VALUE, "py-3 text-right")}>{blue[key] ?? NONE}</td>
          </tr>
        ))}
      </tbody>
    </Panel>
  );
}

const STATS: StatName[] = ["landed", "accuracy", "absorbed", "defense", "takedowns", "tdAccuracy", "tdDefense", "subs"];
const PERCENT = new Set<StatName>(["accuracy", "defense", "tdAccuracy", "tdDefense"]);
const LOWER_IS_BETTER = new Set<StatName>(["absorbed"]);

// Grows from the middle toward its corner. The better number is brighter.
function Bar({ side, share, better }: { side: Side; share: number; better: boolean }) {
  return (
    <span className="relative h-[7px] flex-1 overflow-hidden rounded-pill bg-track">
      <span
        className={cn("absolute inset-y-0 rounded-pill", side === "red" ? "right-0" : "left-0", better ? "bg-ink" : "bg-ink/30")}
        style={{ width: `${share * 100}%` }}
      />
    </span>
  );
}

export function FightStats({ tape, names }: Props) {
  const { t } = useLocale();
  return (
    <Panel title={t.fight.stats} meta={t.fight.statsMeta} names={names} note={t.fight.statsNote}>
      {STATS.map((stat) => {
        const red = tape.red.stats[stat];
        const blue = tape.blue.stats[stat];
        const show = (value?: number) => (value === undefined ? NONE : PERCENT.has(stat) ? `${value}%` : value);
        // Percents are out of 100, the rest out of the bigger of the two.
        const full = PERCENT.has(stat) ? 100 : Math.max(red ?? 0, blue ?? 0) || 1;
        const differ = red !== undefined && blue !== undefined && red !== blue;
        const redBetter = differ && red > blue !== LOWER_IS_BETTER.has(stat);
        const blueBetter = differ && !redBetter;
        return (
          <tbody key={stat}>
            <tr className="border-t border-line">
              <td className={cn(VALUE, "pt-3 text-left", !redBetter && "text-ink2")}>{show(red)}</td>
              <th scope="row" className="pt-3 text-[13px] leading-tight font-semibold text-balance text-ink2">
                {t.fight.statRows[stat]}
              </th>
              <td className={cn(VALUE, "pt-3 text-right", !blueBetter && "text-ink2")}>{show(blue)}</td>
            </tr>
            <tr aria-hidden="true">
              <td colSpan={3} className="pt-2 pb-3">
                <span className="flex gap-1">
                  <Bar side="red" share={(red ?? 0) / full} better={redBetter} />
                  <Bar side="blue" share={(blue ?? 0) / full} better={blueBetter} />
                </span>
              </td>
            </tr>
          </tbody>
        );
      })}
    </Panel>
  );
}
