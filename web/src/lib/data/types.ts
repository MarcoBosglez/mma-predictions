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

export type Fighter = {
  name: string;
  lastName: string;
  country?: string; // three-letter code
  flag?: string; // image on ufc.com
  rank?: number;
  champion: boolean;
  record: string;
  photo?: string; // image on ufc.com
  photoLarge?: string; // main event only
};

export type Bout = {
  id: string;
  red: Fighter;
  blue: Fighter;
  weightClass: WeightClass;
  rounds: number;
  segment: Segment;
  position?: Position;
  // Chance that red wins, 0–100. Blue is always the remainder. The
  // market number is the implied probability with the margin removed.
  modelRed?: number; // missing when there's nothing to predict from
  marketRed?: number; // missing until the market posts the fight
  debuts: string[]; // last names of fighters with no earlier UFC fight
};

export type Card = {
  date: string; // YYYY-MM-DD
  updated: string; // YYYY-MM-DD
  bouts: Bout[]; // main event first
};

export type PastBout = {
  order: number; // place on the card, 0 = main event
  winner: string;
  loser: string;
  modelPickedWinner: boolean;
  modelPct: number; // the model's chance for whoever it picked
  marketPickedWinner: boolean;
  marketPct: number; // the market's chance for whoever it favored
  upset: boolean; // the model picked against the market
  method: Method;
  round: number;
};

export type PastEvent = {
  eventId: string;
  title: string;
  date: string;
  live: boolean; // true: predictions published before the event. false: backtest.
  logLossModel: number;
  logLossMarket: number;
  bouts: PastBout[]; // main event first; only fights both sides had a number for
};

// One card in the accuracy chart: how many fights each side called right.
export type AccuracyPoint = {
  id: string;
  date: string;
  model: number;
  market: number;
  fights: number;
};

export type Season = {
  year: string;
  modelPct: number;
  marketPct: number;
  n: number;
};

export type Accuracy = {
  upsetPicks: { hit: number; total: number };
  cards: AccuracyPoint[]; // oldest first
  seasons: Season[];
  backtest: boolean; // some of these numbers come from the backtest
};
