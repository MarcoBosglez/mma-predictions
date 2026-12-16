import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: { theme: { radius: ["card", "panel", "pill"] } },
});

// clsx (conditional classes) + tailwind-merge (last of any conflicting
// utilities wins).
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
