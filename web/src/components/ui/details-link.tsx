"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";
import type { PastBout } from "@/lib/data";
import { cn } from "@/lib/utils";

// To a fight's own page. `cover` makes the whole card around it clickable.
export function DetailsLink({
  bout,
  cover = false,
  className,
}: {
  bout: Pick<PastBout, "slug" | "red" | "blue">;
  cover?: boolean;
  className?: string;
}) {
  const { t } = useLocale();
  return (
    <Link
      href={`/fights/${bout.slug}`}
      prefetch={false}
      className={cn(
        "ui-label inline-flex items-center gap-1 rounded-pill text-sm text-accent hover:text-ink",
        cover && "after:absolute after:inset-0 after:rounded-card",
        className,
      )}
    >
      {t.card.details}
      <span className="sr-only"> {t.card.of(bout.red.name, bout.blue.name)}</span>
      <ChevronRight size={16} aria-hidden="true" />
    </Link>
  );
}
