"use client";

import { MessageSquareText } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import type { Note } from "@/lib/data";
import { cn } from "@/lib/utils";

const GAP = 12; // to the button, and to the edges of the screen

type Place = { left: number; top: number; maxHeight: number; tail: number; above: boolean };

// Centered over the button, or under it when there's more room there.
function placeBy(button: HTMLElement, bubble: HTMLElement): Place {
  const { left, width, top, bottom } = button.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  const center = left + width / 2;
  const above = bubble.offsetHeight + 2 * GAP <= top || top > clientHeight - bottom;
  const maxHeight = (above ? top : clientHeight - bottom) - 2 * GAP;
  const x = Math.max(GAP, Math.min(center - bubble.offsetWidth / 2, clientWidth - bubble.offsetWidth - GAP));
  const y = above ? top - GAP - Math.min(bubble.offsetHeight, maxHeight) : bottom + GAP;
  return { left: x, top: y, maxHeight, tail: center - x, above };
}

// What the author wrote about the fight in src/data/notes.ts: a button next to our pick that opens
// a chat bubble. The browser closes it on a click outside or Esc.
export function EditorNote({ note }: { note: Note }) {
  const { t, locale } = useLocale();
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<Place>(); // only while it's open
  const lang = note[locale] ? locale : locale === "en" ? "es" : "en"; // maybe it's only in one of them
  const isOpen = place !== undefined;

  // It doesn't move with the page, so scrolling closes it.
  useEffect(() => {
    if (!isOpen) return;
    const close = () => bubble.current?.hidePopover();
    window.addEventListener("scroll", close, { passive: true });
    return () => window.removeEventListener("scroll", close);
  }, [isOpen]);

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        aria-label={t.fight.note}
        title={t.fight.note}
        // above the link that covers the whole card
        className="relative z-10 flex size-8 flex-none items-center justify-center rounded-xl rounded-bl-xs bg-ink text-bg transition-transform hover:scale-110"
      >
        <MessageSquareText size={17} aria-hidden="true" />
      </button>
      <div
        ref={bubble}
        id={id}
        popover="auto"
        role="dialog"
        aria-label={t.fight.note}
        onToggle={(e) =>
          setPlace(e.newState === "open" && button.current ? placeBy(button.current, e.currentTarget) : undefined)
        }
        className={cn(
          "fixed inset-auto w-max max-w-[min(320px,calc(100vw-24px))] overflow-visible bg-transparent text-left text-bg drop-shadow-xl",
          !isOpen && "invisible", // until it's in place
        )}
        style={place && { left: place.left, top: place.top }}
      >
        <div className="overflow-y-auto rounded-[20px] bg-ink px-4 pt-2.5 pb-3" style={{ maxHeight: place?.maxHeight }}>
          <p className="kicker text-bg/70">{t.fight.note}</p>
          <p lang={lang} className="mt-0.5 text-[15.5px] leading-normal wrap-anywhere whitespace-pre-line">
            {note[lang]?.trim()}
          </p>
        </div>
        {place && (
          <span
            aria-hidden="true"
            className={cn("absolute size-4 -translate-x-1/2 rotate-45 rounded-[3px] bg-ink", place.above ? "-bottom-1.5" : "-top-1.5")}
            style={{ left: place.tail }}
          />
        )}
      </div>
    </>
  );
}
