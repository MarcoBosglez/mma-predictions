"use client";

import { VersusOdds } from "@/components/about/versus-odds";
import { useLocale } from "@/components/providers/locale-provider";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Accuracy, Numbers } from "@/lib/data";
import { thousands } from "@/lib/format";
import { GITHUB, PORTFOLIO } from "@/lib/site";

export function AboutPage({ numbers, accuracy }: { numbers: Numbers; accuracy: Pick<Accuracy, "tested" | "seasons" | "versus"> }) {
  const { t } = useLocale();
  const { tested } = accuracy;
  const pct = (value: number) => `${value.toFixed(1)}%`;

  const rows = [
    { label: t.about.fights, value: numbers.fights },
    { label: t.about.fighters, value: numbers.fighters },
    { label: t.about.events, value: numbers.events },
    { label: t.about.testedOn, value: tested.n },
  ];

  return (
    <main className="pt-10">
      <div className="grid gap-8 desk:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] desk:gap-12">
        <div>
          <h1 className="font-display text-[clamp(44px,9vw,84px)] leading-[.95] uppercase">{t.about.title}</h1>
          <p className="mt-3 text-lg font-semibold text-accent">{t.about.subtitle}</p>
          <div className="mt-5 max-w-[62ch] space-y-4 text-base leading-relaxed">
            <p>{t.about.why}</p>
            <p>{t.about.weekly}</p>
            <p>{t.about.honest(thousands(tested.n), pct(tested.modelPct), pct(tested.marketPct))}</p>
            <p>{t.about.luck(pct(100 - tested.marketPct))}</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={PORTFOLIO}
              target="_blank"
              rel="noreferrer"
              className="ui-label inline-flex h-11 items-center rounded-pill bg-accent px-5 text-sm text-accent-ink"
            >
              {t.about.portfolio}
            </a>
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="ui-label inline-flex h-11 items-center rounded-pill border border-line bg-panel2 px-5 text-sm hover:text-accent"
            >
              {t.about.github}
            </a>
          </div>
        </div>

        <aside className="glass self-start rounded-card px-5 py-5 desk:px-6">
          <h2 className="kicker text-ink2">{t.about.numbers}</h2>
          <dl className="mt-3">
            <div className="flex flex-col-reverse pb-4">
              <dt className="mt-1.5 text-sm font-semibold text-ink2">{t.about.trainedOn}</dt>
              <dd className="font-display text-[64px] leading-none tracking-[.01em] text-model">
                {thousands(numbers.trained_on)}
              </dd>
            </div>
            {rows.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-4 border-t border-line py-2.5">
                <dt className="text-sm text-ink2">{row.label}</dt>
                <dd className="font-display text-[22px] leading-none tracking-[.01em]">{thousands(row.value)}</dd>
              </div>
            ))}
            <div className="border-t border-line pt-2.5">
              <dt className="text-sm text-ink2">{t.about.builtWith}</dt>
              <dd className="mt-1 font-mono text-[12.5px]">Python · scikit-learn · Next.js · Vercel</dd>
            </div>
          </dl>
        </aside>
      </div>

      <section className="mt-12">
        <SectionHeading title={t.about.howTitle} meta={t.about.howMeta} />
        <ol className="mt-3.5 grid gap-3 desk:grid-cols-2 desk:gap-4">
          {t.about.steps.map((step, i) => (
            <li key={step.title} className="glass flex gap-4 rounded-card px-5 py-[18px]">
              <span aria-hidden="true" className="font-display text-[38px] leading-none text-accent">
                {i + 1}
              </span>
              <div>
                <h3 className="font-bold">{step.title}</h3>
                <p className="mt-1 text-[14.5px] leading-relaxed text-ink2">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <VersusOdds {...accuracy} />
    </main>
  );
}
