// Turns the weekly job's files (web/data, written by pipeline/) into the
// shapes the components use. Only import values from here in server
// components: results.json holds every card since 2023.
import { lastName, readPastBout, scoreCard } from "@/lib/derive";
import fighters from "../../../data/fighters.json";
import numbersFile from "../../../data/numbers.json";
import predictions from "../../../data/predictions.json";
import results from "../../../data/results.json";
import type {
  Accuracy,
  AccuracyPoint,
  Bout,
  Card,
  Fighter,
  MethodChances,
  Numbers,
  PastBout,
  PastEvent,
  PastEventRow,
  PastFighter,
  Season,
  WeightClass,
} from "./types";

export type * from "./types";

const PAST_CARDS_FROM = "2026"; // Past cards starts here. Older ones only count in "By season".
const CHART_CARDS = 20;

type RawFighter = {
  name: string;
  last_name: string | null;
  country: string | null;
  flag: string | null;
  photo: string | null;
  photo_large: string | null;
  rank: number | null;
  champion: boolean;
  record: string;
};

type RawFight = {
  fight_id: string;
  weight_class: string;
  rounds: number;
  segment: string | null;
  red: RawFighter;
  blue: RawFighter;
  odds: { red: number; blue: number } | null;
  prediction: { p_red: number } | null;
  win_methods?: { red: MethodChances; blue: MethodChances }; // 0 to 1
  no_prediction?: { reason: string; fighters: string[] } | null;
};

function toFighter(raw: RawFighter): Fighter {
  return {
    name: raw.name,
    // ufc.com knows that Waldo Cortes Acosta's last name is two words
    lastName: raw.last_name ?? lastName(raw.name),
    country: raw.country ?? undefined,
    flag: raw.flag ?? undefined,
    rank: raw.rank ?? undefined,
    champion: raw.champion,
    // "21-6-0 (1 NC)" -> "21-6". Draws only show when there are any.
    record: raw.record.replace(/\s*\(.*\)$/, "").replace(/-0$/, ""),
    photo: raw.photo ?? undefined,
    photoLarge: raw.photo_large ?? undefined,
  };
}

// "Women's Strawweight" -> "womens-strawweight"
function toWeightClass(raw: string): WeightClass {
  const slug = raw.toLowerCase().replace("'", "").replace(/\s+/g, "-");
  return (/^(catch|open)/.test(slug) ? "catchweight" : slug) as WeightClass;
}

// American odds -> share of the two implied probabilities, which takes
// the bookmaker's margin out.
function marketRed(odds: RawFight["odds"]) {
  if (!odds) return undefined;
  const implied = (o: number) => (o < 0 ? -o / (-o + 100) : 100 / (o + 100));
  return (implied(odds.red) / (implied(odds.red) + implied(odds.blue))) * 100;
}

const toPercents = ({ ko, sub, dec }: MethodChances) => ({ ko: ko * 100, sub: sub * 100, dec: dec * 100 });

function toBout(raw: RawFight, i: number): Bout {
  const red = toFighter(raw.red);
  const blue = toFighter(raw.blue);
  const debuts = raw.no_prediction?.reason === "debut" ? raw.no_prediction.fighters : [];
  return {
    id: raw.fight_id,
    red,
    blue,
    weightClass: toWeightClass(raw.weight_class),
    rounds: raw.rounds,
    segment: raw.segment === "main" || i < 2 ? "main" : "prelims",
    position: i === 0 ? "main-event" : i === 1 ? "co-main" : undefined,
    modelRed: raw.prediction ? raw.prediction.p_red * 100 : undefined,
    marketRed: marketRed(raw.odds),
    methods: raw.win_methods && { red: toPercents(raw.win_methods.red), blue: toPercents(raw.win_methods.blue) },
    debuts: [red, blue].filter((f) => debuts.includes(f.name)).map((f) => f.lastName),
  };
}

// "UFC 335: Oliveira vs. Lopes" -> "UFC 335" and "Oliveira vs. Lopes". A few
// have no colon, like "UFC Freedom 250".
function splitName(event: string) {
  const colon = event.indexOf(": ");
  return colon > 0 ? { series: event.slice(0, colon), title: event.slice(colon + 2) } : { title: event };
}

export const nextCard: Card = {
  ...splitName(predictions.event),
  date: predictions.date,
  updated: predictions.updated_at.slice(0, 10),
  bouts: (predictions.fights as RawFight[]).map(toBout),
};

type RawPastBout = Omit<PastBout, "red" | "blue" | "weightClass" | "modelRed" | "marketRed"> & {
  red: string;
  redId: string;
  blue: string;
  blueId: string;
  weightClass: string;
  modelRed: number | null;
  marketRed: number | null;
};

type RawPastEvent = Pick<PastEvent, "date" | "live" | "logLossModel" | "logLossMarket"> & {
  eventId: string;
  event: string;
  bouts: RawPastBout[];
};

type RawPhoto = Record<"last_name" | "country" | "flag" | "photo", string | null>;

// Photos and flags are kept once per fighter, not in every fight.
function toPastFighter(id: string, name: string): PastFighter {
  const found = (fighters as Record<string, RawPhoto>)[id];
  return {
    name,
    lastName: found?.last_name ?? lastName(name),
    country: found?.country ?? undefined,
    flag: found?.flag ?? undefined,
    photo: found?.photo ?? undefined,
  };
}

function toPastEvent({ eventId, event, bouts, ...rest }: RawPastEvent): PastEvent {
  return {
    ...rest,
    id: eventId,
    ...splitName(event),
    bouts: bouts.map(({ redId, blueId, ...b }) => ({
      ...b,
      red: toPastFighter(redId, b.red),
      blue: toPastFighter(blueId, b.blue),
      weightClass: toWeightClass(b.weightClass),
      modelRed: b.modelRed ?? undefined,
      marketRed: b.marketRed ?? undefined,
      debuts: b.debuts.map(lastName),
    })),
  };
}

const events = (results.events as RawPastEvent[]).map(toPastEvent); // oldest first
const listed = events.filter((e) => e.date >= PAST_CARDS_FROM);

const toPoint = (event: PastEvent): AccuracyPoint => ({ id: event.id, date: event.date, ...scoreCard(event.bouts) });

export const pastEvents: PastEventRow[] = listed
  .map((e) => ({
    ...toPoint(e),
    series: e.series,
    title: e.title,
    live: e.live,
    onCard: e.bouts.length,
    headliners: [e.bouts[0].red, e.bouts[0].blue],
  }))
  .reverse(); // newest first

export const lastCard = listed[listed.length - 1];

export const getPastEvent = (id: string) => listed.find((e) => e.id === id);

function total(cards: AccuracyPoint[]) {
  const sum = (key: "model" | "market" | "fights") => cards.reduce((all, c) => all + c[key], 0);
  const n = sum("fights");
  return { n, modelPct: (sum("model") / n) * 100, marketPct: (sum("market") / n) * 100 };
}

const toSeason = (year: string): Season => ({
  year,
  ...total(events.filter((e) => e.date.startsWith(year)).map(toPoint)),
});

const charted = events.slice(-CHART_CARDS);
// Scored fights where the model picked against the market.
const upsets = charted
  .flatMap((e) => e.bouts.map(readPastBout))
  .filter((b) => b.scored && b.model?.side !== b.market?.side);

export const accuracy: Accuracy = {
  cards: charted.map(toPoint),
  upsetPicks: { hit: upsets.filter((b) => b.model?.side === b.winner).length, total: upsets.length },
  seasons: [...new Set(events.map((e) => e.date.slice(0, 4)))].map(toSeason),
  tested: total(events.map(toPoint)),
  backtest: events.some((e) => !e.live),
};

export const numbers: Numbers = numbersFile;
