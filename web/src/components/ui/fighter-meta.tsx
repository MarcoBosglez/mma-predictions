"use client";

import { useLocale } from "@/components/providers/locale-provider";
import type { Fighter } from "@/lib/data";
import type { Side } from "@/lib/derive";

// Country, rank and record. The blue corner mirrors the red one, so the
// country always sits on the outside.
export function FighterMeta({ fighter, side }: { fighter: Fighter; side: Side }) {
  const { t } = useLocale();
  const country = fighter.country && <span className="font-mono text-[11px]">{fighter.country}</span>;
  const standing = fighter.champion ? t.common.champion : fighter.rank && t.common.rank(fighter.rank);
  const rank = standing && <b className="text-ink">{standing}</b>;

  return (
    <div className="mt-1 text-[13px] font-semibold text-ink2">
      {side === "red" ? (
        <>
          {country && <>{country} · </>}
          {rank} {fighter.record}
        </>
      ) : (
        <>
          {fighter.record} {rank}
          {country && <> · {country}</>}
        </>
      )}
    </div>
  );
}
