import { useLocale } from "@/components/providers/locale-provider";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Accuracy } from "@/lib/data";
import { thousands } from "@/lib/format";
import { cn } from "@/lib/utils";

const percent = (value: number) => `${value.toFixed(1)}%`;

function Bar({ pct, className }: { pct: number; className: string }) {
  return (
    <>
      <span aria-hidden="true" className="block h-[9px] overflow-hidden rounded-pill bg-track">
        <span className={cn("block h-full rounded-pill", className)} style={{ width: `${pct}%` }} />
      </span>
      <span className="mt-1 block font-mono text-[12.5px] leading-none font-bold">{percent(pct)}</span>
    </>
  );
}

// Our picks next to the betting favorites, on the same fights.
export function VersusOdds({ tested, seasons, versus }: Pick<Accuracy, "tested" | "seasons" | "versus">) {
  const { t } = useLocale();
  const text = t.about.versus;
  const { same, different } = versus;
  const rows = [...seasons, { ...tested, year: text.all }];

  const split = [
    { label: text.same, ...same, note: text.sameNote(thousands(same.right), thousands(same.fights)) },
    {
      label: text.different,
      ...different,
      note: text.differentNote(thousands(different.right), thousands(different.fights), percent(different.odds)),
    },
  ];

  return (
    <section className="mt-12">
      <SectionHeading title={text.title} meta={text.meta(thousands(tested.n), seasons[0].year)} />
      <div className="mt-3.5 grid gap-4 desk:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="glass min-w-0 rounded-card px-5 py-[18px]">
          <h3 className="kicker text-ink2">{text.byYear}</h3>
          <table className="mt-3 w-full table-fixed text-left text-[13.5px]">
            <thead>
              <tr className="kicker align-bottom text-[10px]">
                <th scope="col" className="w-14 pb-2 text-ink2">
                  {text.year}
                </th>
                <th scope="col" className="pr-4 pb-2 text-model">
                  {text.ours}
                </th>
                <th scope="col" className="pr-4 pb-2 text-market">
                  {text.favorites}
                </th>
                <th scope="col" className="w-14 pb-2 text-right text-ink2">
                  {text.fights}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ year, modelPct, marketPct, n }) => (
                <tr key={year} className="border-t border-line">
                  <th scope="row" className="py-2.5 font-mono font-bold">
                    {year}
                  </th>
                  <td className="py-2.5 pr-4">
                    <Bar pct={modelPct} className="bg-model" />
                  </td>
                  <td className="py-2.5 pr-4">
                    <Bar pct={marketPct} className="bg-market" />
                  </td>
                  <td className="py-2.5 text-right font-mono text-[12.5px] text-ink2">{thousands(n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[12.5px] leading-normal text-ink2">{text.yearNote}</p>
        </div>

        <div className="glass rounded-card px-5 py-[18px]">
          <h3 className="kicker text-ink2">{text.split}</h3>
          <dl className="mt-3 space-y-4">
            {split.map(({ label, right, fights, note }) => (
              <div key={label} className="border-t border-line pt-3.5">
                <dt className="font-bold">{label}</dt>
                <dd>
                  <span className="mt-1.5 block font-display text-[42px] leading-none tracking-[.01em] text-model">
                    {percent((right / fights) * 100)}
                  </span>
                  <span className="mt-1.5 block text-[13.5px] leading-normal text-ink2">{note}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
