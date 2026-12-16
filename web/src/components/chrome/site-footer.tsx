"use client";

import { useLocale } from "@/components/providers/locale-provider";

export function SiteFooter() {
  const { t } = useLocale();
  const sources = [
    { name: "ufcstats.com", href: "https://www.ufcstats.com", gives: t.footer.stats },
    { name: "ufc.com", href: "https://www.ufc.com", gives: t.footer.photos },
    { name: "Ultimate UFC Dataset (mdabbert, CC BY 4.0)", href: "https://www.kaggle.com/datasets/mdabbert/ultimate-ufc-dataset", gives: t.footer.pastOdds },
    { name: "Greco1899/scrape_ufc_stats", href: "https://github.com/Greco1899/scrape_ufc_stats", gives: t.footer.pastFights },
  ];
  return (
    <footer className="mt-8 space-y-2 pb-10 text-[13px] font-semibold text-ink2">
      <div className="flex flex-wrap justify-between gap-x-3 gap-y-1">
        <span>{t.footer.project}</span>
        <span>{t.footer.disclaimer}</span>
      </div>
      <p>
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
