"use client";

import { Check, Minus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale } from "@/components/providers/locale-provider";
import { SectionHeading } from "@/components/ui/section-heading";
import type { Fight, LastFight } from "@/lib/data";
import type { Side } from "@/lib/derive";
import { dateWithYear } from "@/lib/format";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

const ICONS = { win: Check, loss: X, draw: Minus, nc: Minus };
const TIP_WIDTH = 256;
const TIP_ROOM = 130; // above the icon. With less, it opens below.

function Icon({ result }: { result: LastFight["result"] }) {
  const Mark = ICONS[result];
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-6 flex-none items-center justify-center rounded-md",
        result === "win" ? "bg-won text-won-ink" : "bg-ink/20 text-ink",
      )}
    >
      <Mark size={15} strokeWidth={3.2} />
    </span>
  );
}

// What there is to say about one fight, in words.
function describe(fight: LastFight, t: Dictionary, locale: Locale) {
  const { rank, method } = fight;
  let standing = "";
  if (!fight.ufc) standing = t.lastFights.outside;
  else if (rank === null) standing = t.lastFights.unranked;
  else if (rank !== undefined) standing = rank === 0 ? t.lastFights.champion : t.lastFights.rank(rank);

  const how = method === "dec" ? t.methods.dec : method !== "other" ? t.method[method] : "";
  return {
    title: t.lastFights.results[fight.result](fight.opponent),
    standing,
    how: [how, fight.round && t.lastFights.round(fight.round), fight.weightClass && t.weight[fight.weightClass]]
      .filter(Boolean)
      .join(" · "),
    where: `${fight.event} · ${dateWithYear(fight.date, locale)}`,
  };
}

// The little row on a fighter's photo, newest first. Hovering or tapping a mark says who it was against.
export function LastFights({ fights, past, side }: { fights: LastFight[]; past: boolean; side: Side }) {
  const { t, locale } = useLocale();
  const [tip, setTip] = useState<{ index: number; box: DOMRect }>();
  const row = useRef<HTMLUListElement>(null);
  const isOpen = tip !== undefined;

  // A tap anywhere else closes it, and so does scrolling, because it doesn't move with the page.
  useEffect(() => {
    if (!isOpen) return;
    const close = () => setTip(undefined);
    const tapped = (e: PointerEvent) => !row.current?.contains(e.target as Node) && close();
    window.addEventListener("scroll", close, { passive: true, capture: true });
    window.addEventListener("pointerdown", tapped);
    return () => {
      window.removeEventListener("scroll", close, { capture: true });
      window.removeEventListener("pointerdown", tapped);
    };
  }, [isOpen]);

  if (fights.length === 0) return null;
  const open = (index: number, target: Element) => setTip({ index, box: target.getBoundingClientRect() });

  return (
    <div className={cn("relative z-10 mt-2 flex w-fit flex-col gap-1", side === "blue" && "ml-auto items-end")}>
      <p className="text-[11.5px] leading-tight font-semibold text-ink2">
        {(past ? t.lastFights.before : t.lastFights.title)(fights.length)}
      </p>
      <ul ref={row} className="-m-0.5 flex">
        {fights.map((fight, index) => {
          const { title, standing } = describe(fight, t, locale);
          return (
            <li
              key={fight.date + fight.opponent}
              className="cursor-help p-0.5"
              onPointerEnter={(e) => e.pointerType === "mouse" && open(index, e.currentTarget)}
              onPointerLeave={(e) => e.pointerType === "mouse" && setTip(undefined)}
              onClick={(e) => (tip?.index === index ? setTip(undefined) : open(index, e.currentTarget))}
            >
              <Icon result={fight.result} />
              <span className="sr-only">{[title, standing].filter(Boolean).join(", ")}</span>
            </li>
          );
        })}
      </ul>
      {tip && createPortal(<Tip {...describe(fights[tip.index], t, locale)} box={tip.box} />, document.body)}
    </div>
  );
}

function Tip({ title, standing, how, where, box }: ReturnType<typeof describe> & { box: DOMRect }) {
  const { clientWidth, clientHeight } = document.documentElement;
  const left = Math.min(Math.max(box.left + box.width / 2 - TIP_WIDTH / 2, 8), clientWidth - TIP_WIDTH - 8);
  const place = box.top > TIP_ROOM ? { bottom: clientHeight - box.top + 6 } : { top: box.bottom + 6 };
  return (
    <div
      aria-hidden="true" // every mark already says it to screen readers
      className="pointer-events-none fixed z-50 rounded-panel border border-ink/25 bg-bg px-3.5 py-2.5 text-left text-[13px] leading-snug text-ink2 shadow-xl shadow-black/40"
      style={{ left, width: TIP_WIDTH, ...place }}
    >
      <p className="text-[14.5px] font-bold text-ink">{title}</p>
      {standing && <p className="font-semibold text-ink">{standing}</p>}
      <p className="mt-1">{how}</p>
      <p>{where}</p>
    </div>
  );
}

// The same fights written out, on a fight's own page.
export function LastFightsSection({ bout, past }: { bout: Fight["bout"]; past: boolean }) {
  const { t, locale } = useLocale();
  const corners = [bout.red, bout.blue].filter((fighter) => fighter.lastFights.length > 0);
  if (corners.length === 0) return null;
  const most = Math.max(...corners.map((fighter) => fighter.lastFights.length));
  return (
    <section className="mt-10">
      <SectionHeading title={t.lastFights.title(most)} meta={past ? t.lastFights.metaPast : t.lastFights.meta} />
      <div className="mt-3.5 grid items-start gap-4 desk:grid-cols-2">
        {corners.map((fighter) => (
          <div key={fighter.name} className="glass min-w-0 rounded-card px-4 pt-[18px] pb-2 desk:px-6">
            <h3 className="font-display text-[24px] leading-tight tracking-[.01em] uppercase">{fighter.name}</h3>
            <ul className="mt-2">
              {fighter.lastFights.map((fight) => {
                const { title, standing, how, where } = describe(fight, t, locale);
                return (
                  <li key={fight.date + fight.opponent} className="flex gap-3 border-t border-line py-2.5 text-[13px] leading-snug text-ink2">
                    <Icon result={fight.result} />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <b className="text-[15px] text-ink">{title}</b>
                        {standing && <span className="font-semibold text-ink">{standing}</span>}
                      </p>
                      <p className="flex flex-wrap justify-between gap-x-3">
                        <span>{how}</span>
                        <span>{where}</span>
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
