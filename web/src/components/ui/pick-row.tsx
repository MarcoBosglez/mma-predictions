"use client";

import Link from "next/link";
import { useLocale } from "@/components/providers/locale-provider";
import { Avatar } from "@/components/ui/avatar";
import { ResultBadge } from "@/components/ui/result-badge";
import type { Fight } from "@/lib/data";
import { readBout } from "@/lib/derive";

// One line per fight, linked to its page: who the model picks, over whom, how sure it is, and the weight class.
export function PickRow({ fight }: { fight: Fight["others"][number] }) {
  const { t } = useLocale();
  const { model } = readBout(fight);
  const pick = model && fight[model.side];
  const other = model?.side === "red" ? fight.blue : fight.red;
  return (
    <li className="border-t border-line first:border-t-0">
      <Link
        href={`/fights/${fight.slug}`}
        prefetch={false}
        className="flex items-center gap-3 rounded-panel py-2 transition-colors hover:bg-panel2"
      >
        <Avatar fighter={pick ?? fight.red} picked={pick !== null} className="size-9" />
        <span className="min-w-0 flex-1 text-sm leading-snug">
          {pick ? (
            <>
              <b>{pick.lastName}</b> <span className="text-ink2">{t.compare.over(other.lastName)}</span>
            </>
          ) : (
            <span className="text-ink2">{t.compare.noPick(fight.red.lastName, fight.blue.lastName)}</span>
          )}
          <span className="block text-xs text-ink2">{t.weight[fight.weightClass]}</span>
        </span>
        {model && <span className="font-mono text-[13px] font-bold text-model">{model.pct}%</span>}
        {fight.right !== undefined && <ResultBadge right={fight.right} />}
      </Link>
    </li>
  );
}
