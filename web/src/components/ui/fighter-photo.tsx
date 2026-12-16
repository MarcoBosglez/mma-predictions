"use client";

import Image from "next/image";
import { useState } from "react";
import type { PastFighter } from "@/lib/data";

// Fills its parent, which must be positioned. Photos load straight from
// ufc.com; without one, or if it fails to load, a silhouette shows.
export function FighterPhoto({ fighter, large = false }: {
  fighter: PastFighter & { photoLarge?: string };
  large?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const src = (large && fighter.photoLarge) || fighter.photo;

  if (src && !failed) {
    return (
      <Image
        src={src}
        alt={fighter.name}
        fill
        unoptimized
        loading={large ? "eager" : "lazy"}
        onError={() => setFailed(true)}
        className="object-cover object-top"
      />
    );
  }
  return (
    <svg
      viewBox="0 0 200 240"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className="absolute inset-x-0 bottom-0 h-[88%] w-full fill-ink2 opacity-35"
    >
      <circle cx="100" cy="78" r="46" />
      <path d="M10 240c0-62 40-100 90-100s90 38 90 100z" />
    </svg>
  );
}
