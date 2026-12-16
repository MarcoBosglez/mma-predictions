// Turns the weekly job's files (web/data, written by pipeline/) into the
// shapes the components use. Only import values from here in server
// components: results.json holds every card since 2023.
import { lastName } from "@/lib/derive";
import predictions from "../../../data/predictions.json";
import results from "../../../data/results.json";
import type { Accuracy, AccuracyPoint, Bout, Card, Fighter, PastEvent, Season, WeightClass } from "./types";

export type * from "./types";

const PAST_CARDS = 8; // listed under "Past cards"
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
    debuts: [red, blue].filter((f) => debuts.includes(f.name)).map((f) => f.lastName),
  };
}

export const nextCard: Card = {
  date: predictions.date,
  updated: predictions.updated_at.slice(0, 10),
  bouts: (predictions.fights as RawFight[]).map(toBout),
};

const events = results.events as PastEvent[]; // oldest first

export const pastEvents = events.slice(-PAST_CARDS);

const toPoint = (event: PastEvent): AccuracyPoint => ({
  id: event.eventId,
  date: event.date,
  model: event.bouts.filter((b) => b.modelPickedWinner).length,
  market: event.bouts.filter((b) => b.marketPickedWinner).length,
  fights: event.bouts.length,
});

function toSeason(year: string): Season {
  const cards = events.filter((e) => e.date.startsWith(year)).map(toPoint);
  const sum = (key: "model" | "market" | "fights") => cards.reduce((total, c) => total + c[key], 0);
  const n = sum("fights");
  return { year, n, modelPct: (sum("model") / n) * 100, marketPct: (sum("market") / n) * 100 };
}

const charted = events.slice(-CHART_CARDS);
const upsets = charted.flatMap((e) => e.bouts).filter((b) => b.upset);

export const accuracy: Accuracy = {
  cards: charted.map(toPoint),
  upsetPicks: { hit: upsets.filter((b) => b.modelPickedWinner).length, total: upsets.length },
  seasons: [...new Set(events.map((e) => e.date.slice(0, 4)))].map(toSeason),
  backtest: events.some((e) => !e.live),
};
