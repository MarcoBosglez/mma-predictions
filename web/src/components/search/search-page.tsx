"use client";

import Link from "next/link";
import { ChevronRight, ExternalLink, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Avatar } from "@/components/ui/avatar";
import { ResultBadge } from "@/components/ui/result-badge";
import type { SearchFight, SearchFighter, SearchIndex } from "@/lib/data";
import { toSplit } from "@/lib/derive";
import { dateWithYear } from "@/lib/format";
import { cn } from "@/lib/utils";

const MOST_FIGHTERS = 10;
const UFC_STATS = "http://ufcstats.com/fighter-details/";

// Lowercase without accents, so "jose" finds "José".
const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const isLetter = (char: string) => /[\p{L}\p{N}]/u.test(char);
const words = (text: string) => fold(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Every word typed has to start a word of the name. Words can run together,
// so "omalley" finds "O'Malley" and "cortesacosta" finds "Cortes-Acosta".
function matches(name: string, typed: string[]) {
  const parts = words(name);
  const starts = parts.map((_, k) => parts.slice(k).join(""));
  return typed.every((word) => starts.some((start) => start.startsWith(word)));
}

// The name with the letters that matched marked.
function Marked({ name, typed }: { name: string; typed: string[] }) {
  const chars = Array.from(name);
  const folded = chars.map(fold);
  const marked = new Array<boolean>(chars.length).fill(false);
  chars.forEach((_, i) => {
    if (!isLetter(folded[i]) || (i > 0 && isLetter(folded[i - 1]))) return; // only where a word starts
    for (const word of typed) {
      let j = i;
      let seen = "";
      const hit: number[] = [];
      while (j < chars.length && seen.length < word.length) {
        if (isLetter(folded[j])) {
          seen += folded[j];
          hit.push(j);
        }
        j++;
      }
      if (seen.startsWith(word)) hit.forEach((k) => (marked[k] = true));
    }
  });
  return (
    <>
      {chars.map((char, i) =>
        marked[i] ? (
          <mark key={i} className="bg-accent/25 text-ink">
            {char}
          </mark>
        ) : (
          char
        ),
      )}
    </>
  );
}

function FightRow({ fight, me, index }: { fight: SearchFight; me: string; index: SearchIndex }) {
  const { t, locale } = useLocale();
  const side = fight.red === me ? "red" : "blue";
  const them = index.fighters[side === "red" ? fight.blue : fight.red];
  const pick = fight.modelRed === undefined ? null : toSplit(fight.modelRed);
  const picked = pick && index.fighters[pick.side === "red" ? fight.red : fight.blue];
  const winner = fight.result === "red" || fight.result === "blue" ? fight.result : null;
  const outcome = !fight.result
    ? null
    : fight.result === "nc"
      ? "nc"
      : fight.result === "draw"
        ? "draw"
        : fight.result === side
          ? "win"
          : "loss";

  return (
    <Link
      href={`/fights/${fight.slug}`}
      className="grid grid-cols-[1fr_18px] items-center gap-x-5 gap-y-2 px-4 py-3.5 transition-colors hover:bg-panel2 tablet:grid-cols-[150px_minmax(0,1fr)_auto_18px] desk:px-[22px]"
    >
      <span className="min-w-0">
        <span className="kicker block text-ink2">{dateWithYear(fight.date, locale)}</span>
        <span className="mt-0.5 block text-sm leading-snug">
          {fight.series && <span className="text-ink2">{fight.series}: </span>}
          {fight.title}
        </span>
      </span>
      <ChevronRight size={18} aria-hidden="true" className="row-span-3 justify-self-end text-ink2 tablet:order-last tablet:row-span-1" />
      <span className="flex min-w-0 items-center gap-3">
        <Avatar fighter={them} className="size-10" />
        <span className="min-w-0">
          <span className={cn("block font-semibold leading-snug", outcome === "win" && "text-won")}>
            {outcome ? t.lastFights.results[outcome](them.name) : t.search.vs(them.name)}
          </span>
          <span className="block text-xs text-ink2">
            {t.weight[fight.weightClass]}
            {!fight.result && <span> · {t.search.nextCard}</span>}
          </span>
        </span>
      </span>
      <span className="flex items-center gap-2.5 text-sm tablet:justify-end">
        {pick && picked ? (
          <span>
            {t.card.ourPick}:{" "}
            <b className="whitespace-nowrap text-model">
              {picked.lastName} {pick.pct}%
            </b>
          </span>
        ) : (
          <span className="text-ink2">{t.card.noPick}</span>
        )}
        {pick && winner && <ResultBadge right={pick.side === winner} />}
      </span>
    </Link>
  );
}

function FighterGroup({ id, fighter, fights, typed, index }: {
  id: string;
  fighter: SearchFighter;
  fights: SearchFight[];
  typed: string[];
  index: SearchIndex;
}) {
  const { t } = useLocale();
  return (
    <section className="glass overflow-hidden rounded-card">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line px-4 py-3.5 desk:px-[22px]">
        <Avatar fighter={fighter} className="size-14" />
        <div className="min-w-0 flex-[1_1_200px]">
          <h2 className="font-display text-[26px] leading-tight tracking-[.01em] uppercase">
            <Marked name={fighter.name} typed={typed} />
          </h2>
          <p className="text-xs text-ink2">{t.search.fights(fights.length)}</p>
        </div>
        <a
          href={UFC_STATS + id}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-pill border border-line px-3 py-1.5 text-[13px] transition-colors hover:bg-panel2"
        >
          {t.search.profile}
          <ExternalLink size={14} aria-hidden="true" />
        </a>
      </div>
      <ul className="divide-y divide-line">
        {fights.map((fight) => (
          <li key={fight.slug}>
            <FightRow fight={fight} me={id} index={index} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SearchPage({ index, initial }: { index: SearchIndex; initial: string }) {
  const { t } = useLocale();
  const [query, setQuery] = useState(initial);
  const typed = useMemo(() => words(query), [query]);
  const ready = typed.join("").length >= 2;

  // Matching fighters, the closest names first, then whoever fought last.
  const found = useMemo(() => {
    if (!ready) return [];
    const exact = typed.join(" ");
    return Object.entries(index.fighters)
      .filter(([, fighter]) => matches(fighter.name, typed))
      .map(([id, fighter]) => ({
        id,
        fighter,
        exact: words(fighter.name).join(" ") === exact,
        fights: index.fights.filter((f) => f.red === id || f.blue === id), // newest first
      }))
      .sort((a, b) => Number(b.exact) - Number(a.exact) || b.fights[0].date.localeCompare(a.fights[0].date));
  }, [index, typed, ready]);
  const fightCount = new Set(found.flatMap((group) => group.fights.map((f) => f.slug))).size;

  function type(text: string) {
    setQuery(text);
    const q = text.trim();
    window.history.replaceState(null, "", q ? `?q=${encodeURIComponent(q)}` : window.location.pathname);
  }

  return (
    <main className="pt-10">
      <h1 className="font-display text-[clamp(40px,8vw,72px)] leading-none uppercase">{t.search.title}</h1>
      <p className="mt-4 max-w-[75ch] text-base leading-relaxed text-ink2">{t.search.intro}</p>

      <form role="search" onSubmit={(e) => e.preventDefault()} className="mt-7 max-w-[560px]">
        <label htmlFor="fighter-search" className="kicker block text-ink2">
          {t.search.label}
        </label>
        <div className="glass mt-2 flex items-center gap-3 rounded-pill px-4 focus-within:ring-2 focus-within:ring-accent">
          <Search size={18} aria-hidden="true" className="flex-none text-ink2" />
          <input
            id="fighter-search"
            type="search"
            value={query}
            onChange={(e) => type(e.target.value)}
            placeholder={t.search.placeholder}
            autoComplete="off"
            spellCheck={false}
            autoFocus={!initial}
            className="h-12 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-ink2/70"
          />
        </div>
      </form>

      <p aria-live="polite" className="mt-4 font-mono text-xs tracking-[.02em] text-ink2">
        {!ready ? t.search.hint : found.length ? t.search.found(found.length, fightCount) : t.search.none(query.trim())}
      </p>

      <div className="mt-4 flex flex-col gap-4">
        {found.slice(0, MOST_FIGHTERS).map((group) => (
          <FighterGroup key={group.id} {...group} typed={typed} index={index} />
        ))}
      </div>
      {found.length > MOST_FIGHTERS && (
        <p className="mt-4 text-sm text-ink2">{t.search.more(found.length - MOST_FIGHTERS)}</p>
      )}
    </main>
  );
}
