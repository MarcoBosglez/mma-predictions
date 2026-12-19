import type { LastFight, Method, StatName, WeightClass, WinMethod } from "@/lib/data";
import type { BoutKind } from "@/lib/derive";

export type Locale = "en" | "es";

export const LOCALES: Locale[] = ["en", "es"];
export const LOCALE_COOKIE = "locale";
export const LOCALE_HEADER = "x-locale"; // set by src/proxy.ts on the /es addresses

// The address of a page in each language: "/past" and "/es/past".
export const inLocale = (path: string, locale: Locale) => (locale === "es" ? `/es${path === "/" ? "" : path}` : path);
export const withoutLocale = (path: string) => path.replace(/^\/es(?=\/|$)/, "") || "/";

export type PageLabel = { title: string; description: string };
export type FightLabel = {
  red: string; // full names
  blue: string;
  event: string;
  date: string;
  pick?: { name: string; pct: number };
  result?: { winner?: string; loser?: string };
};

// Every visible string on the site. Sentences built from data are
// functions, so each language controls its own word order.
export type Dictionary = {
  // Titles and descriptions for Google and link previews. Only here, not on the page.
  seo: {
    // `picks` has the top fights, `more` is how many are left
    home: (card: { event: string; date: string; picks: { name: string; over: string; pct: number }[]; more: number }) => PageLabel;
    past: PageLabel;
    event: (event: { event: string; date: string; model: number; fights: number }) => PageLabel;
    fight: (fight: FightLabel) => PageLabel;
    about: (trainedOn: string, testedOn: string) => PageLabel;
    search: PageLabel;
  };
  nav: { label: string; nextCard: string; past: string; search: string; about: string };
  backToTop: string;
  switchLanguage: string; // written in the language it switches to
  logo: { tagline: string; home: string };
  notice: { title: string; body: string };
  common: {
    rank: (n: number) => string;
    champion: string;
  };
  kind: Record<Extract<BoutKind, "upset" | "flip" | "noPick">, string>;
  hero: {
    kicker: (date: string) => string;
    overKicker: (date: string) => string; // once it's over
    versus: string;
    fights: (n: number) => string;
  };
  card: {
    title: string;
    overTitle: string; // once it's over
    meta: (date: string, updated: string) => string;
    filter: string;
    all: string;
    main: string;
    prelims: string;
    mainEvent: string;
    coMain: string;
    rounds: (n: number) => string;
    ourPick: string;
    noPick: string;
    // `agrees` with the pick: undefined without one
    odds: (name: string, pct: number, agrees?: boolean) => string;
    noOdds: string;
    oddsHint: string; // what the odds are
    debut: (names: string[]) => string; // no pick
    debutPick: (names: string[]) => string; // there's a pick
    details: string; // link to the fight's page
    of: (red: string, blue: string) => string; // after `details`, for screen readers
    noStats: string;
  };
  weight: Record<WeightClass, string>;
  accuracy: {
    title: string;
    meta: (fights: string, year: string) => string;
    view: string;
    running: string;
    perCard: string;
    runningTitle: string;
    perCardTitle: string;
    runningNote: (since: string) => string;
    perCardNote: string;
    guessNote: string; // the dashed line
    cardColumn: string;
    recent: (cards: number) => string;
    since: (year: string) => string;
    bySure: string;
    chance: string; // column: the model's chance for its pick
    right: string; // column: how often those picks won
    fights: string; // column
    sureNote: string;
    season: (year: string) => string;
    backtestTitle: string;
    backtestNote: string;
    seeCards: string;
  };
  questions: {
    title: string;
    meta: string;
    list: (fights: string, model: string, market: string) => { question: string; answer: string }[];
  };
  past: {
    title: string;
    event: string; // next to an event's date
    intro: string;
    month: (cards: number) => string;
    fights: (n: number) => string;
    backtest: string;
    back: string;
    scored: (scored: number, onCard: number) => string;
    favorites: (right: number, scored: number) => string; // the betting favorites on that card
    winner: string;
    draw: string;
    noContest: string;
    noWinner: string;
    odds: (name: string, pct: number, agrees?: boolean) => string;
    noOdds: string;
    statsOnly: string;
    titleBout: string;
    right: string;
    wrong: string;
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
    close: string;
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
  // A fighter's last five fights.
  lastFights: {
    title: (n: number) => string;
    before: (n: number) => string; // on a past fight's photo, so short
    meta: string;
    metaPast: string;
    results: Record<LastFight["result"], (opponent: string) => string>;
    // what the opponent was ranked that night
    rank: (n: number) => string;
    champion: string;
    unranked: string;
    outside: string; // not a UFC fight, so no rankings
    round: (n: number) => string;
  };
  // A fight's own page.
  fight: {
    next: string; // back to the next card
    kicker: string;
    pastKicker: string;
    question: (red: string, blue: string) => string;
    pastQuestion: (red: string, blue: string) => string;
    title: string; // title bout
    note: string; // the author's comment on the fight
    won: (winner: string, loser: string, by?: string, when?: { round: number; time: string }) => string;
    by: Record<Exclude<Method, "other">, string>; // inside `won`
    noWinner: (why: string) => string; // draw or no contest
    chance: (pick: string, other: string, pct: number) => string;
    chancePast: (pick: string, pct: number, right?: boolean) => string;
    close: string;
    noPick: string;
    ending: (name: string, by: string, pct: number, judges: number) => string;
    // `agrees` with the model: undefined when the model has no pick
    market: (name: string, pct: number, agrees: boolean | undefined, past: boolean) => string;
    noMarket: string;
    debut: (names: string[], past: boolean) => string;
    tape: string;
    tapeRows: Record<"record" | "ufcRecord" | "age" | "height" | "reach" | "stance", string>;
    stances: Record<string, string>;
    stats: string;
    statsMeta: string;
    statRows: Record<StatName, string>;
    statsNote: string;
    others: string;
  };
  about: {
    title: string;
    subtitle: string;
    why: string;
    weekly: string;
    honest: (fights: string, model: string, market: string) => string;
    luck: (favoritesLost: string) => string;
    portfolio: string;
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
    // Our picks next to the betting favorites.
    versus: {
      title: string;
      meta: (fights: string, year: string) => string;
      byYear: string;
      year: string;
      ours: string;
      favorites: string;
      fights: string;
      all: string;
      yearNote: string;
      split: string;
      same: string;
      sameNote: (right: string, fights: string) => string;
      different: string;
      differentNote: (right: string, fights: string, odds: string) => string;
    };
  };
  search: {
    title: string;
    intro: string;
    label: string; // above the box
    placeholder: string;
    hint: string; // before two letters are typed
    found: (fighters: number, fights: number) => string;
    none: (query: string) => string;
    more: (fighters: number) => string; // matches that aren't shown
    fights: (n: number) => string; // under a fighter's name
    profile: string; // link to their page on ufcstats.com
    nextCard: string;
    vs: (opponent: string) => string; // a fight that hasn't happened yet
  };
  notFound: { title: string; body: string };
  footer: {
    madeBy: (name: string) => string;
    portfolio: string;
    disclaimerTitle: string;
    disclaimer: (name: string) => string;
    sources: string;
    stats: string;
    photos: string;
    pastOdds: string;
    pastFights: string;
    otherFights: string;
    pastRankings: string;
    news: string;
  };
};
