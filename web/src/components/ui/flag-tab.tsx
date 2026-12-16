import type { PastFighter } from "@/lib/data";
import type { Side } from "@/lib/derive";
import { cn } from "@/lib/utils";

// The fighter's flag from ufc.com, in the card's outer top corner, fading
// toward the middle. The country code next to the record says the same.
export function FlagTab({ fighter, side }: { fighter: PastFighter; side: Side }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute top-0 z-10 h-[38px] w-[58px] bg-panel2 bg-center bg-no-repeat saturate-85",
        side === "red"
          ? "left-0 rounded-br-panel mask-[linear-gradient(90deg,#000_55%,transparent)]"
          : "right-0 rounded-bl-panel mask-[linear-gradient(270deg,#000_55%,transparent)]",
      )}
      // The files are 512px squares with the flag in the middle 72%, so
      // this size makes the flag itself fill the tab.
      style={fighter.flag ? { backgroundImage: `url("${fighter.flag}")`, backgroundSize: "84px" } : undefined}
    />
  );
}
