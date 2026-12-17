import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { JsonLd } from "@/components/json-ld";
import { PastEventPage } from "@/components/past/past-event-page";
import { getPastEvent } from "@/lib/data";
import { scoreCard } from "@/lib/derive";
import { longDate } from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { eventNames, pageMeta } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = getPastEvent((await params).id);
  if (!event) return {};
  const locale = await getLocale();
  const label = DICTIONARIES[locale].seo.event({
    ...eventNames(event),
    ...scoreCard(event.bouts),
    date: longDate(event.date, locale),
  });
  return pageMeta(`/past/${event.id}`, locale, label);
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const event = getPastEvent(id);
  if (!event) notFound();
  if (event.id !== id) permanentRedirect(`/past/${event.id}`); // an old link, with the ufcstats id

  const { past } = DICTIONARIES[await getLocale()];
  const trail = [
    { name: past.title, item: `${SITE_URL}/past` },
    { name: eventNames(event).event, item: `${SITE_URL}/past/${event.id}` },
  ];
  return (
    <>
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: trail.map((step, i) => ({ "@type": "ListItem", position: i + 1, ...step })),
        }}
      />
      <PastEventPage event={event} />
    </>
  );
}
