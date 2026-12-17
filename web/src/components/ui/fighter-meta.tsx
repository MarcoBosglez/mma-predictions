"use client";

import { useLocale } from "@/components/providers/locale-provider";
import type { AnyBout } from "@/lib/data";
import type { Side } from "@/lib/derive";

// Country, rank and record. The blue corner mirrors the red one, so the
// country always sits on the outside.
export function FighterMeta({ fighter, side }: { fighter: AnyBout[Side]; side: Side }) {
  const { t } = useLocale();
  const country = fighter.country && <span className="font-mono text-[11px]">{fighter.country}</span>;
  const standing = fighter.champion ? t.common.champion : fighter.rank && t.common.rank(fighter.rank);
  const rank = standing && <b className="text-ink">{standing}</b>;
  const dot = country && (rank || fighter.record) ? " · " : "";

  return (
    <div className="mt-1 text-[13px] font-semibold text-ink2">
      {side === "red" ? (
        <>
          {country}
          {dot}
          {rank} {fighter.record}
        </>
      ) : (
        <>
          {fighter.record} {rank}
          {dot}
          {country}
        </>
      )}
    </div>
  );
}
