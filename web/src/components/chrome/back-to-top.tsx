"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { useLocale } from "@/components/providers/locale-provider";
import { cn } from "@/lib/utils";

const SHOW_AFTER = 600; // pixels scrolled

// Stays in the corner once the visitor is down the page. globals.css makes
// the scroll smooth, or instant for people who turned animations off.
export function BackToTop() {
  const { t } = useLocale();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > SHOW_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  return (
    <button
      type="button"
      title={t.backToTop}
      aria-label={t.backToTop}
      onClick={() => window.scrollTo({ top: 0 })}
      className={cn(
        "fixed right-4 bottom-4 z-20 inline-flex size-12 items-center justify-center rounded-pill bg-accent text-accent-ink shadow-[0_6px_18px_rgba(0,0,0,.45)] transition-[opacity,translate] duration-200 desk:right-7 desk:bottom-7",
        // `invisible` also takes it out of the Tab order while it's hidden.
        !shown && "invisible translate-y-3 opacity-0",
      )}
    >
      <ArrowUp size={22} aria-hidden="true" />
    </button>
  );
}
