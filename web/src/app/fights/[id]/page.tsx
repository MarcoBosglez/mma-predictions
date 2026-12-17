import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { FightPage } from "@/components/fight/fight-page";
import { JsonLd } from "@/components/json-ld";
import { getFight } from "@/lib/data";
import { readBout, readPastBout } from "@/lib/derive";
import { longDate } from "@/lib/format";
import { DICTIONARIES } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { eventNames, pageMeta } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const fight = getFight((await params).id);
  if (!fight) return {};
  const locale = await getLocale();
  const { bout, event, past } = fight;
  const { model } = readBout(bout);
  const winner = past && readPastBout(past.bout).winner;
  const label = DICTIONARIES[locale].seo.fight({
    red: bout.red.name,
    blue: bout.blue.name,
    event: event.series ?? event.title,
    date: longDate(event.date, locale),
    pick: model ? { name: bout[model.side].name, pct: model.pct } : undefined,
    result: past && (winner ? { winner: bout[winner].name, loser: bout[winner === "red" ? "blue" : "red"].name } : {}),
  });
  const path = `/fights/${bout.slug}`;
  return pageMeta(path, locale, label, `${path}/opengraph-image`);
}

export default async function Page({ params }: Props) {
  const { id } = await params;
  const fight = getFight(id);
  if (!fight) notFound();
  const { bout, event, past } = fight;
  if (bout.slug !== id) permanentRedirect(`/fights/${bout.slug}`); // ufcstats switched the corners

  const name = `${bout.red.name} vs ${bout.blue.name}`;
  const text = DICTIONARIES[await getLocale()];
  const trail = [
    ...(past ? [{ name: text.past.title, item: `${SITE_URL}/past` }] : []),
    { name: past ? eventNames(event).event : text.nav.nextCard, item: SITE_URL + event.href },
    { name, item: `${SITE_URL}/fights/${bout.slug}` },
  ];
  return (
    <>
      <JsonLd
        data={{
          "@type": "BreadcrumbList",
          itemListElement: trail.map((step, i) => ({ "@type": "ListItem", position: i + 1, ...step })),
        }}
      />
      {!past && (
        <JsonLd
          data={{
            "@type": "SportsEvent",
            name: `${name} (${eventNames(event).event})`,
            sport: "Mixed martial arts",
            startDate: event.date,
            location: { "@type": "Place", name: event.location, address: event.location },
            competitor: [bout.red, bout.blue].map((f) => ({ "@type": "Person", name: f.name })),
          }}
        />
      )}
      <FightPage fight={fight} />
    </>
  );
}
