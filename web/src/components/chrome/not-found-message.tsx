"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers/locale-provider";

export function NotFoundMessage() {
  const { t } = useLocale();
  return (
    <main className="min-h-[50dvh] pt-12">
      <h1 className="font-display text-[clamp(40px,8vw,72px)] leading-none uppercase">{t.notFound.title}</h1>
      <p className="mt-5 max-w-[60ch] text-base leading-relaxed text-ink2">{t.notFound.body}</p>
      <Link
        href="/past"
        className="ui-label mt-6 inline-flex h-11 items-center rounded-pill bg-accent px-5 text-sm text-accent-ink"
      >
        {t.past.back}
      </Link>
    </main>
  );
}
