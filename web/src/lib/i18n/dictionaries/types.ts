import type { Method, WeightClass, WinMethod } from "@/lib/data";
import type { BoutKind, Verdict } from "@/lib/derive";

export type Locale = "en" | "es";

export const LOCALES: Locale[] = ["en", "es"];
export const LOCALE_COOKIE = "locale";

// Every visible string on the site. Sentences built from data are
// functions, so each language controls its own word order.
export type Dictionary = {
  description: string; // for search results and link previews
  nav: { label: string; nextCard: string; past: string; about: string };
  switchLanguage: string; // written in the language it switches to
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
    seeCards: string;
  };
  past: {
    title: string;
    intro: string;
    month: (cards: number) => string;
    fights: (n: number) => string;
    backtest: string;
    logLoss: string;
    lowerIsBetter: string;
    verdict: Record<Verdict, string>;
    back: string;
    scored: (scored: number, onCard: number) => string;
    winner: string;
    draw: string;
    noContest: string;
    noWinner: string;
    noMarket: string;
    statsOnly: string;
    titleBout: string;
    won: string;
    lost: string;
  };
  method: Record<Method, string>;
  compare: {
    title: string;
    meta: (fights: number) => string;
    last: string;
    next: string;
    right: string;
    picks: string;
    average: string;
    against: string;
    over: (name: string) => string;
    noPick: (red: string, blue: string) => string;
    seeAll: (fights: number) => string;
  };
  methods: Record<WinMethod, string> & {
    title: string;
    by: Record<WinMethod, string>; // inside `likeliest`
    likeliest: (name: string, by: string, pct: number) => string;
    decision: (pct: number) => string;
  };
  about: {
    title: string;
    subtitle: string;
    why: string;
    weekly: string;
    honest: (fights: string, model: string, market: string) => string;
    github: string;
    numbers: string;
    trainedOn: string;
    fights: string;
    fighters: string;
    events: string;
    testedOn: string;
    builtWith: string;
    howTitle: string;
    howMeta: string;
    steps: { title: string; body: string }[];
  };
  notFound: { title: string; body: string };
  footer: {
    madeBy: (name: string) => string;
    disclaimerTitle: string;
    disclaimer: (name: string) => string;
    sources: string;
    stats: string;
    photos: string;
    pastOdds: string;
    pastFights: string;
  };
};
