"use client";

import { Ban } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";

export function Notice() {
  const { t } = useLocale();
  return (
    <div
      role="note"
      className="mt-[18px] flex items-center gap-3 rounded-panel border border-market/45 bg-market/10 px-[18px] py-3 text-sm leading-[1.45]"
    >
      <Ban size={22} aria-hidden="true" className="flex-none text-market" />
      <p>
        <b className="text-market">{t.notice.title}</b> {t.notice.body}
      </p>
    </div>
  );
}
