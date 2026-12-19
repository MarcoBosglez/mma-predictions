// What the components read. index.ts builds these from web/data/*.json,
// and lib/derive.ts works out every tag, pick, gap and W/L from them.

export type WeightClass =
  | "strawweight"
  | "flyweight"
  | "bantamweight"
  | "featherweight"
  | "lightweight"
  | "welterweight"
  | "middleweight"
  | "light-heavyweight"
  | "heavyweight"
  | "womens-strawweight"
  | "womens-flyweight"
  | "womens-bantamweight"
  | "womens-featherweight"
  | "catchweight";

export type Segment = "main" | "prelims";
export type Position = "main-event" | "co-main";
export type Method = "ko" | "sub" | "ud" | "sd" | "md" | "dq" | "other";

// A chance for each way of winning, in percent.
export type WinMethod = "ko" | "sub" | "dec";
export type MethodChances = Record<WinMethod, number>;

// One of the fights a fighter had before this one.
export type LastFight = {
  date: string; // YYYY-MM-DD
  event: string; // "UFC 290", "LFA 200"
  ufc: boolean;
  opponent: string;
  result: "win" | "loss" | "draw" | "nc";
  method: Method | "dec"; // "dec": a decision, nobody wrote down which kind
  round?: number;
  weightClass?: WeightClass;
  // The opponent's that night. 0: the champion. null: not ranked. Missing: not a UFC fight, or nobody knows.
  rank?: number | null;
};

export type Fighter = {
  name: string;
  lastName: string;
  country?: string; // three-letter code
  flag?: string; // image on ufc.com
  rank?: number;
  champion: boolean;
  record?: string; // "21-6". Missing in backtests: ufcstats only has today's.
  photo?: string; // image on ufc.com
  photoLarge?: string; // main event only
  lastFights: LastFight[]; // up to five, newest first
};

// A comment on a fight, from src/data/notes.ts.
export type Note = { en?: string; es?: string };

export type Bout = {
  id: string;
  slug: string; // its page: /fights/yair-rodriguez-vs-steve-garcia-2027-01-16
  red: Fighter;
  blue: Fighter;
  weightClass: WeightClass;
  titleBout: boolean;
  rounds?: number;
  segment: Segment;
  position?: Position;
  // Chance that red wins, 0–100. Blue is always the remainder. The
  // market number is the implied probability with the margin removed.
  modelRed?: number; // missing when there's nothing to predict from
  marketRed?: number; // missing until the market posts the fight
  debuts: string[]; // last names of fighters with no earlier UFC fight
  // Each corner's three add up to the model's chance for it.
  methods?: { red: MethodChances; blue: MethodChances };
  note?: Note;
};

// What the fight cards draw: a fight on the next card, or a past one, which knows less about the fighters.
export type AnyBout = Omit<Bout, "red" | "blue" | "segment"> &
  Record<"red" | "blue", PastFighter & Partial<Omit<Fighter, keyof PastFighter>>>;

export type Card = {
  series?: string; // same split as in PastEvent
  title: string;
  date: string; // YYYY-MM-DD
  location: string; // "Las Vegas, Nevada, USA"
  updated: string; // YYYY-MM-DD
  bouts: Bout[]; // main event first
  results?: Record<string, PastBout>; // by fight id, from the event until the next card takes its place
};

export type Outcome = "red" | "blue" | "draw" | "nc";

export type PastFighter = Pick<Fighter, "name" | "lastName" | "country" | "flag" | "photo"> & {
  lastFights?: LastFight[]; // only on the event's own page
};

export type PastBout = {
  id: string;
  slug: string;
  order: number; // place on the card, 0 = main event
  position?: Position;
  red: PastFighter;
  blue: PastFighter;
  result: Outcome;
  weightClass: WeightClass;
  titleBout: boolean;
  modelRed?: number; // same meaning as in Bout
  marketRed?: number;
  debuts: string[];
  rounds?: number; // scheduled. Only on the event's own page, like lastFights and note
  note?: Note;
  method: Method;
  round: number; // the one it ended in
  time: string; // into the last round, "4:12"
};

export type PastEvent = {
  id: string; // in its address: "ufc-335-oliveira-vs-lopes-2026"
  statsId: string; // on ufcstats.com
  series?: string; // "UFC 335", "UFC Fight Night"
  title: string; // "Oliveira vs. Lopes"
  date: string;
  live: boolean; // true: predictions published before the event. false: backtest.
  bouts: PastBout[]; // main event first
};

// Career numbers going into the fight, from ufcstats.com.
export type StatName =
  | "landed"
  | "accuracy"
  | "absorbed"
  | "defense"
  | "takedowns"
  | "tdAccuracy"
  | "tdDefense"
  | "subs";

export type Tape = {
  record?: string;
  ufcRecord?: string;
  age?: number; // on fight night
  heightCm?: number;
  reachCm?: number;
  stance?: string;
  stats: Partial<Record<StatName, number>>;
};

// A fight's own page, before or after it happens.
export type Fight = {
  bout: Bout;
  tape: { red: Tape; blue: Tape };
  event: { series?: string; title: string; date: string; location?: string; href: string };
  past?: { bout: PastBout; live: boolean }; // once it's over
  others: (Pick<Bout, "id" | "slug" | "weightClass" | "modelRed" | "marketRed"> & {
    red: PastFighter;
    blue: PastFighter;
    right?: boolean; // once somebody won: whether the model called it
  })[];
};

// One card's score: how many fights each side called right. `fights` only
// counts the ones with a winner and a number from both.
export type AccuracyPoint = {
  id: string;
  date: string;
  model: number;
  market: number;
  fights: number;
};

// One row of the Past cards page.
export type PastEventRow = AccuracyPoint & Pick<PastEvent, "series" | "title" | "live"> & {
  onCard: number;
  headliners: PastFighter[]; // the main event
};

export type Season = {
  year: string;
  modelPct: number;
  marketPct: number;
  n: number;
};

// Picks with a chance from `from`% to `to`%, and how many of them won.
export type Band = { from: number; to: number; right: number; fights: number };

// Our picks next to the betting favorites. `odds` is the chance the odds gave our picks, on average.
export type VersusOdds = {
  same: { right: number; fights: number };
  different: { right: number; fights: number; odds: number };
};

export type Accuracy = {
  cards: AccuracyPoint[]; // oldest first
  seasons: Season[];
  bands: Band[]; // every season together, the closest picks first
  tested: { right: number; n: number; modelPct: number; marketPct: number }; // every season together
  versus: VersusOdds;
  backtest: boolean; // some of these numbers come from the backtest
};

// What the data holds, for the About page.
export type Numbers = {
  fights: number;
  fighters: number;
  events: number;
  since: string; // date of the first event
  trained_on: number;
};

// The search page: every fight with a page, newest first. Each fighter is kept once, by their ufcstats id.
export type SearchFighter = Pick<PastFighter, "name" | "lastName" | "photo">;

export type SearchFight = {
  slug: string;
  date: string;
  series?: string; // the event, split like PastEvent's
  title: string;
  weightClass: WeightClass;
  red: string; // ufcstats ids, in SearchIndex.fighters
  blue: string;
  modelRed?: number;
  result?: Outcome; // missing until it's fought
};

export type SearchIndex = { fighters: Record<string, SearchFighter>; fights: SearchFight[] };
