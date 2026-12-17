"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers/locale-provider";
import { AUTHOR, PORTFOLIO } from "@/lib/site";

export function SiteFooter() {
  const { t } = useLocale();
  const sources = [
    { name: "ufcstats.com", href: "https://www.ufcstats.com", gives: t.footer.stats },
    { name: "ufc.com", href: "https://www.ufc.com", gives: t.footer.photos },
    {
      name: "Ultimate UFC Dataset (mdabbert, CC BY 4.0)",
      href: "https://www.kaggle.com/datasets/mdabbert/ultimate-ufc-dataset",
      gives: t.footer.pastOdds,
    },
    { name: "Greco1899/scrape_ufc_stats", href: "https://github.com/Greco1899/scrape_ufc_stats", gives: t.footer.pastFights },
    { name: "Fight Canon", href: "https://github.com/jadevit/fight-canon-db", gives: t.footer.otherFights },
    { name: "nlbair/ufc-data (CC BY 4.0)", href: "https://github.com/nlbair/ufc-data", gives: t.footer.pastRankings },
    { name: "Wikipedia", href: "https://en.wikipedia.org", gives: t.footer.news },
  ];
  return (
    <footer className="mt-14 border-t border-line pt-6 pb-10 text-[13px] leading-relaxed text-ink2">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <Link href="/about" className="font-display text-[20px] leading-none tracking-[.01em] text-ink uppercase hover:text-accent">
          {t.footer.madeBy(AUTHOR)}
        </Link>
        <a href={PORTFOLIO} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
          {t.footer.portfolio}
        </a>
      </div>
      <p className="mt-2.5 max-w-[95ch]">
        <b className="text-ink">{t.footer.disclaimerTitle}</b> {t.footer.disclaimer(AUTHOR)}
      </p>
      <p className="mt-2.5">
        {t.footer.sources}:{" "}
        {sources.map(({ name, href, gives }, i) => (
          <span key={href}>
            {i > 0 && " · "}
            {gives}{" "}
            <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-ink">
              {name}
            </a>
          </span>
        ))}
      </p>
    </footer>
  );
}
