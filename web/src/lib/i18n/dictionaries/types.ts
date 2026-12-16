import type { Method, WeightClass } from "@/lib/data";
import type { BoutKind, Verdict } from "@/lib/derive";

export type Locale = "en" | "es";

export const LOCALES: Locale[] = ["en", "es"];
export const LOCALE_COOKIE = "locale";

// Every visible string on the site. Sentences built from data are
// functions, so each language controls its own word order.
export type Dictionary = {
  description: string; // for search results and link previews
  nav: { label: string; nextCard: string; past: string; how: string };
  prefs: {
    group: string;
    // Read by screen readers around the visible theme name.
    themePrefix: string;
    themeSuffix: string;
    night: string;
    paper: string;
    // Written in the language it switches to.
    switchLanguage: string;
  };
  logo: { tagline: string; home: string };
  notice: { title: string; body: string };
  common: {
    model: string;
    market: string;
    pick: string;
    rank: (n: number) => string;
    champion: string;
  };
  kind: Record<BoutKind, string>;
  hero: {
    kicker: (date: string) => string;
    versus: string;
    gap: string;
    gapNote: (points: number, name: string) => string;
    noGap: string;
    split: (modelPick: string, marketPick: string) => string;
    together: (pick: string) => string;
    modelOnly: (pick: string) => string;
    noPick: string;
    fights: (n: number) => string;
  };
  card: {
    title: string;
    meta: (date: string, updated: string) => string;
    filter: string;
    all: string;
    main: string;
    prelims: string;
    mainEvent: string;
    coMain: string;
    rounds: (n: number) => string;
    against: string;
    gap: (points: number) => string;
    // Fights where one side has no number.
    noPick: string;
    noMarket: string;
    statsOnly: string;
    debut: (names: string[]) => string;
    noStats: string;
  };
  weight: Record<WeightClass, string>;
  accuracy: {
    title: string;
    meta: (cards: number) => string;
    view: string;
    running: string;
    perCard: string;
    runningTitle: string;
    perCardTitle: string;
    runningNote: (since: string) => string;
    perCardNote: (won: number, total: number) => string;
    cardColumn: string;
    upsets: string;
    cardsWon: string;
    bySeason: string;
    season: string;
    backtestTitle: string;
    backtestNote: string;
  };
  past: {
    title: string;
    meta: string;
    fights: (n: number) => string;
    backtest: string;
    logLoss: string;
    verdict: Record<Verdict, string>;
    main: string;
    coMain: string;
    bout: string;
    result: string;
    modelPick: string;
    marketPick: string;
    method: string;
    def: string;
    won: string;
    lost: string;
  };
  method: Record<Method, string>;
  how: { title: string; body: string; back: string };
  footer: {
    project: string;
    disclaimer: string;
    sources: string;
    stats: string;
    photos: string;
    pastOdds: string;
    pastFights: string;
  };
};
