import { FighterPhoto } from "@/components/ui/fighter-photo";
import type { PastFighter } from "@/lib/data";
import { cn } from "@/lib/utils";

// A fighter's photo in a circle. The model's pick gets the orange ring.
export function Avatar({ fighter, picked = false, className }: { fighter: PastFighter; picked?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        "relative block flex-none overflow-hidden rounded-pill border-2 bg-panel2",
        picked ? "border-model ring-3 ring-model/25" : "border-line",
        className,
      )}
    >
      <FighterPhoto fighter={fighter} />
    </span>
  );
}
