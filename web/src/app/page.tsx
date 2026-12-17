import type { Metadata } from "next";
import { AccuracySection } from "@/components/home/accuracy-section";
import { CardCompare } from "@/components/home/card-compare";
import { FightList } from "@/components/home/fight-list";
import { MainEvent } from "@/components/home/main-event";
import { Questions } from "@/components/home/questions";
import { JsonLd } from "@/components/json-ld";
import { accuracy, lastCard, nextCard } from "@/lib/data";
import { readBout } from "@/lib/derive";
import { longDate } from "@/lib/format";
import { DICTIONARIES, inLocale } from "@/lib/i18n/dictionaries";
import { getLocale } from "@/lib/i18n/server";
import { eventNames, pageMeta } from "@/lib/seo";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  // The text under the title on Google: this card and our picks for its two biggest fights.
  const picks = nextCard.bouts.flatMap((bout) => {
    const { model } = readBout(bout);
    if (!model) return [];
    return { name: bout[model.side].lastName, over: bout[model.side === "red" ? "blue" : "red"].lastName, pct: model.pct };
  }).slice(0, 2);
  const { event } = eventNames(nextCard);
  const card = { event, date: longDate(nextCard.date, locale), picks, more: nextCard.bouts.length - picks.length };
  return pageMeta("/", locale, DICTIONARIES[locale].seo.home(card));
}

export default async function Home() {
  const locale = await getLocale();
  return (
    <main>
      <JsonLd data={{ "@type": "WebSite", name: SITE_NAME, alternateName: ["Mantis MMA", "MMA Predictions"], url: `${SITE_URL}/` }} />
      {/* The date Google can show next to the result. */}
      <JsonLd
        data={{
          "@type": "WebPage",
          url: SITE_URL + inLocale("/", locale),
          inLanguage: locale,
          dateModified: nextCard.updated,
        }}
      />
      <JsonLd
        data={{
          "@type": "SportsEvent",
          name: eventNames(nextCard).event,
          sport: "Mixed martial arts",
          startDate: nextCard.date,
          location: { "@type": "Place", name: nextCard.location, address: nextCard.location },
          organizer: { "@type": "Organization", name: "UFC", url: "https://www.ufc.com" },
          competitor: nextCard.bouts.flatMap((b) => [b.red, b.blue]).map((f) => ({ "@type": "Person", name: f.name })),
        }}
      />
      <MainEvent card={nextCard} />
      <CardCompare last={lastCard} next={nextCard} />
      <FightList card={nextCard} />
      <AccuracySection accuracy={accuracy} />
      <Questions tested={accuracy.tested} />
    </main>
  );
}
