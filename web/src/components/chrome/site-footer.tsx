"use client";

import { useLocale } from "@/components/providers/locale-provider";

export function SiteFooter() {
  const { t } = useLocale();
  return (
    <footer className="mt-8 flex flex-wrap justify-between gap-3 pb-10 text-[13px] font-semibold text-ink2">
      <span>{t.footer.project}</span>
      <span>{t.footer.disclaimer}</span>
    </footer>
  );
}
