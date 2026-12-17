"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Accuracy } from "@/lib/data";
import { thousands } from "@/lib/format";

export function Questions({ tested }: { tested: Accuracy["tested"] }) {
  const { t } = useLocale();
  const pct = (value: number) => `${value.toFixed(1)}%`;

  return (
    <section className="mt-12">
      <SectionHeading title={t.questions.title} meta={t.questions.meta} />
      <div className="mt-3.5 grid gap-3 desk:grid-cols-2 desk:gap-4">
        {t.questions.list(thousands(tested.n), pct(tested.modelPct), pct(tested.marketPct)).map(({ question, answer }) => (
          <div key={question} className="glass rounded-card px-5 py-[18px]">
            <h3 className="text-[17px] leading-snug font-bold text-balance">{question}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink2">{answer}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
