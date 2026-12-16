"use client";

import { PastCard } from "@/components/home/past-card";
import { useLocale } from "@/components/providers/locale-provider";
import { SectionHeading } from "@/components/ui/section-heading";
import type { PastEvent } from "@/lib/data";

export function PastCards({ events }: { events: PastEvent[] }) {
  const { t } = useLocale();
  const newestFirst = [...events].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <section id="past" className="mt-12 scroll-mt-6">
      <SectionHeading title={t.past.title} meta={t.past.meta} />
      <div className="mt-3.5 flex flex-col gap-3">
        {newestFirst.map((event, i) => (
          <PastCard key={event.eventId} event={event} defaultOpen={i === 0} />
        ))}
      </div>
    </section>
  );
}
