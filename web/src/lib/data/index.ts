// Turns the weekly job's files (web/data, written by pipeline/) into the
// shapes the components use. Only import values from here in server
// components: results.json holds every card since 2023.
import { notes } from "@/data/notes";
import { lastName, pickedRight, readPastBout, scoreCard } from "@/lib/derive";
import detailsFile from "../../../data/details.json";
import fighters from "../../../data/fighters.json";
import numbersFile from "../../../data/numbers.json";
import predictions from "../../../data/predictions.json";
import results from "../../../data/results.json";
import type {
  Accuracy,
  AccuracyPoint,
  Bout,
  Card,
  Fight,
  Fighter,
  LastFight,
  MethodChances,
  Note,
  Numbers,
  PastBout,
  PastEvent,
  PastEventRow,
  PastFighter,
  SearchFight,
  SearchIndex,
  Season,
  Band,
  Tape,
  VersusOdds,
  WeightClass,
} from "./types";

export type * from "./types";

const PAST_CARDS_FROM = "2026"; // Past cards starts here. Older ones only count in "By season".
const CHART_CARDS = 20;

// The tale of the tape: in predictions.json for the next card, in details.json for past ones.
type RawTape = {
  record: string | null;
  ufc_record: string | null;
  dob: string | null;
  height_cm: number | null;
  reach_cm: number | null;
  stance: string | null;
  sig_str_landed_per_min: number | null;
  sig_str_accuracy_pct: number | null;
  sig_str_absorbed_per_min: number | null;
  sig_str_defense_pct: number | null;
  td_per_15_min: number | null;
  td_accuracy_pct: number | null;
  td_defense_pct: number | null;
  sub_att_per_15_min: number | null;
  last_fights: RawLastFight[];
};

type RawLastFight = Pick<LastFight, "date" | "event" | "ufc" | "opponent" | "result" | "method" | "rank"> & {
  round: number | null;
  weight_class: string | null;
};

type RawMethods = { red: MethodChances; blue: MethodChances }; // 0 to 1

type RawDetails = { rounds: number | null; win_methods: RawMethods | null; red: RawTape; blue: RawTape };

type RawFighter = RawTape & {
  name: string;
  fighter_id: string; // on ufcstats.com
  last_name: string | null;
  country: string | null;
  flag: string | null;
  photo: string | null;
  photo_large: string | null;
  rank: number | null;
  champion: boolean;
};

type RawFight = {
  fight_id: string;
  weight_class: string;
  title_bout: boolean;
  rounds: number;
  segment: string | null;
  red: RawFighter;
  blue: RawFighter;
  odds: { red: number; blue: number } | null;
  prediction: { p_red: number } | null;
  win_methods?: RawMethods;
  debuts: string[];
};

// "UFC 335: Oliveira vs. Lopes" -> "ufc-335-oliveira-vs-lopes"
const toSlug = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

// With the date, because some pairs fight twice in a year.
const fightSlug = (red: string, blue: string, date: string) => toSlug(`${red} vs ${blue} ${date}`);

// By the last part of the address, so a whole one copied from the browser works too.
const notesBySlug = new Map(
  Object.entries(notes)
    .filter(([, note]) => note.en?.trim() || note.es?.trim())
    .map(([address, note]) => [address.split("/").pop() ?? address, note]),
);

// ufcstats sometimes switches the corners after a fight, and the address with them.
const noteFor = (red: string, blue: string, date: string): Note | undefined =>
  notesBySlug.get(fightSlug(red, blue, date)) ?? notesBySlug.get(fightSlug(blue, red, date));

// "21-6-0 (1 NC)" -> "21-6". Draws only show when there are any.
const shortRecord = (record: string | null) => record?.replace(/\s*\(.*\)$/, "").replace(/^(\d+-\d+)-0$/, "$1");

const toLastFights = (raw: RawLastFight[]): LastFight[] =>
  raw.map(({ round, weight_class, ...fight }) => ({
    ...fight,
    round: round ?? undefined,
    weightClass: weight_class === null ? undefined : toWeightClass(weight_class),
  }));

function toFighter(raw: RawFighter): Fighter {
  return {
    name: raw.name,
    // ufc.com knows that Waldo Cortes Acosta's last name is two words
    lastName: raw.last_name ?? lastName(raw.name),
    country: raw.country ?? undefined,
    flag: raw.flag ?? undefined,
    rank: raw.rank ?? undefined,
    champion: raw.champion,
    record: shortRecord(raw.record),
    photo: raw.photo ?? undefined,
    photoLarge: raw.photo_large ?? undefined,
    lastFights: toLastFights(raw.last_fights),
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

const percents = ({ ko, sub, dec }: MethodChances) => ({ ko: ko * 100, sub: sub * 100, dec: dec * 100 });
const toMethods = (raw?: RawMethods | null) => raw && { red: percents(raw.red), blue: percents(raw.blue) };

const POSITIONS = ["main-event", "co-main"] as const;

function toTape(raw: RawTape, date: string): Tape {
  const years = raw.dob ? Number(date.slice(0, 4)) - Number(raw.dob.slice(0, 4)) : undefined;
  const birthday = raw.dob !== null && date.slice(5) >= raw.dob.slice(5); // already had it that year
  return {
    record: shortRecord(raw.record),
    ufcRecord: raw.ufc_record ?? undefined,
    age: years === undefined ? undefined : years - (birthday ? 0 : 1),
    heightCm: raw.height_cm ?? undefined,
    reachCm: raw.reach_cm ?? undefined,
    stance: raw.stance ?? undefined,
    stats: {
      landed: raw.sig_str_landed_per_min ?? undefined,
      accuracy: raw.sig_str_accuracy_pct ?? undefined,
      absorbed: raw.sig_str_absorbed_per_min ?? undefined,
      defense: raw.sig_str_defense_pct ?? undefined,
      takedowns: raw.td_per_15_min ?? undefined,
      tdAccuracy: raw.td_accuracy_pct ?? undefined,
      tdDefense: raw.td_defense_pct ?? undefined,
      subs: raw.sub_att_per_15_min ?? undefined,
    },
  };
}

function toBout(raw: RawFight, i: number): Bout {
  const red = toFighter(raw.red);
  const blue = toFighter(raw.blue);
  return {
    id: raw.fight_id,
    slug: fightSlug(raw.red.name, raw.blue.name, predictions.date),
    red,
    blue,
    weightClass: toWeightClass(raw.weight_class),
    titleBout: raw.title_bout,
    rounds: raw.rounds,
    segment: raw.segment === "main" || i < 2 ? "main" : "prelims",
    position: POSITIONS[i],
    modelRed: raw.prediction ? raw.prediction.p_red * 100 : undefined,
    marketRed: marketRed(raw.odds),
    methods: toMethods(raw.win_methods) ?? undefined,
    debuts: [red, blue].filter((f) => raw.debuts.includes(f.name)).map((f) => f.lastName),
    note: noteFor(raw.red.name, raw.blue.name, predictions.date),
  };
}

// "UFC 335: Oliveira vs. Lopes" -> "UFC 335" and "Oliveira vs. Lopes". A few
// have no colon, like "UFC Freedom 250".
function splitName(event: string) {
  const colon = event.indexOf(": ");
  return colon > 0 ? { series: event.slice(0, colon), title: event.slice(colon + 2) } : { title: event };
}

const rawFights = predictions.fights as RawFight[];

type RawPastBout = Omit<PastBout, "slug" | "position" | "red" | "blue" | "weightClass" | "modelRed" | "marketRed"> & {
  red: string;
  redId: string;
  blue: string;
  blueId: string;
  weightClass: string;
  modelRed: number | null;
  marketRed: number | null;
};

type RawPastEvent = Pick<PastEvent, "date" | "live"> & {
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
    id: toSlug(`${event} ${rest.date.slice(0, 4)}`),
    statsId: eventId,
    ...splitName(event),
    bouts: bouts.map(({ redId, blueId, ...b }) => ({
      ...b,
      slug: fightSlug(b.red, b.blue, rest.date),
      position: POSITIONS[b.order],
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

// The day after an event the home page still shows its card, now with the results.
const finished = listed.find((e) => e.statsId === predictions.event_id);

const SWITCHED = { red: "blue", blue: "red", draw: "draw", nc: "nc" } as const;

// The card's own fights with their result. ufcstats sometimes switches the corners after a fight.
function resultsFor(bouts: Bout[], event: PastEvent): Card["results"] {
  return Object.fromEntries(
    event.bouts.flatMap((past) => {
      const bout = bouts.find((b) => b.id === past.id);
      if (!bout) return [];
      const { red, blue, modelRed, marketRed } = bout;
      const result = red.name === past.red.name ? past.result : SWITCHED[past.result];
      return [[past.id, { ...past, red, blue, modelRed, marketRed, result }]];
    }),
  );
}

const announced = rawFights.map(toBout);
const resultsById = finished && resultsFor(announced, finished);

export const nextCard: Card = {
  ...splitName(predictions.event),
  date: predictions.date,
  location: predictions.location,
  updated: predictions.updated_at.slice(0, 10),
  bouts: resultsById ? announced.filter((b) => resultsById[b.id]) : announced, // without fights that fell through
  results: resultsById,
};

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

// The one before the card on the home page.
export const lastCard = listed.filter((e) => e !== finished).slice(-1)[0];

const details = detailsFile as unknown as Record<string, RawDetails>;

// By its address, or by the ufcstats id that used to be the address.
export function getPastEvent(id: string): PastEvent | undefined {
  const event = listed.find((e) => e.id === id || e.statsId === id);
  return event && { ...event, bouts: event.bouts.map((b) => withDetails(b, event.date)) };
}

// With the scheduled rounds, everyone's last five before that night and the note.
function withDetails(bout: PastBout, date: string): PastBout {
  const { rounds, red, blue } = details[bout.id];
  return {
    ...bout,
    rounds: rounds ?? undefined,
    red: { ...bout.red, lastFights: toLastFights(red.last_fights) },
    blue: { ...bout.blue, lastFights: toLastFights(blue.last_fights) },
    note: noteFor(bout.red.name, bout.blue.name, date),
  };
}

// A row in "More fights on this card". Only what it shows, so the pages stay small.
const toRow = ({ id, slug, weightClass, modelRed, marketRed, red, blue }: Bout | PastBout) => {
  const person = ({ name, lastName, photo }: PastFighter) => ({ name, lastName, photo });
  return { id, slug, weightClass, modelRed, marketRed, red: person(red), blue: person(blue) };
};

const nextFight = (bout: Bout, i: number): Fight => ({
  bout,
  tape: { red: toTape(rawFights[i].red, nextCard.date), blue: toTape(rawFights[i].blue, nextCard.date) },
  event: { series: nextCard.series, title: nextCard.title, date: nextCard.date, location: nextCard.location, href: "/" },
  others: nextCard.bouts.filter((b) => b !== bout).map(toRow),
});

function pastFight(event: PastEvent, past: PastBout): Fight {
  const { rounds, win_methods, ...raw } = details[past.id];
  const tape = { red: toTape(raw.red, event.date), blue: toTape(raw.blue, event.date) };
  return {
    bout: {
      ...past,
      red: { ...past.red, champion: false, record: tape.red.record, lastFights: toLastFights(raw.red.last_fights) },
      blue: { ...past.blue, champion: false, record: tape.blue.record, lastFights: toLastFights(raw.blue.last_fights) },
      rounds: rounds ?? undefined,
      segment: "main",
      methods: toMethods(win_methods) ?? undefined,
      note: noteFor(past.red.name, past.blue.name, event.date),
    },
    tape,
    event: { series: event.series, title: event.title, date: event.date, href: `/past/${event.id}` },
    past: { bout: past, live: event.live },
    others: event.bouts.filter((b) => b !== past).map((b) => ({ ...toRow(b), right: pickedRight(b) })),
  };
}

// After an event its fights are in both files for a while. The result wins.
const upcoming = finished ? [] : nextCard.bouts;

// By its address. ufcstats sometimes switches the corners after a fight, so "B vs A" finds it too.
export function getFight(slug: string): Fight | undefined {
  const is = ({ red, blue }: { red: PastFighter; blue: PastFighter }, date: string) =>
    slug === fightSlug(red.name, blue.name, date) || slug === fightSlug(blue.name, red.name, date);
  const i = upcoming.findIndex((b) => is(b, nextCard.date));
  if (i >= 0) return nextFight(upcoming[i], i);
  const event = listed.find((e) => slug.endsWith(e.date) && e.bouts.some((b) => is(b, e.date)));
  const past = event?.bouts.find((b) => is(b, event.date));
  return event && past && pastFight(event, past);
}

// Shows up in the terminal when a note has a typo in its address.
for (const slug of notesBySlug.keys()) {
  if (!getFight(slug)) console.warn(`src/data/notes.ts: there is no fight at /fights/${slug}`);
}

// Every fight with a page for the search, newest first, and their fighters once each.
function searchIndex(): SearchIndex {
  const fighters: SearchIndex["fighters"] = {};
  // The next card's own photos first: fighters.json may not have someone yet.
  const keep = (id: string, name: string, photo?: string) => {
    const past = toPastFighter(id, name);
    fighters[id] ??= { name, lastName: past.lastName, photo: photo ?? past.photo };
    return id;
  };
  const next: SearchFight[] = upcoming.map((b) => {
    const raw = rawFights.find((f) => f.fight_id === b.id)!;
    return {
      slug: b.slug,
      date: nextCard.date,
      series: nextCard.series,
      title: nextCard.title,
      weightClass: b.weightClass,
      red: keep(raw.red.fighter_id, b.red.name, b.red.photo),
      blue: keep(raw.blue.fighter_id, b.blue.name, b.blue.photo),
      modelRed: b.modelRed,
    };
  });
  const past = (results.events as RawPastEvent[])
    .filter((e) => e.date >= PAST_CARDS_FROM)
    .reverse()
    .flatMap((e) =>
      e.bouts.map(
        (b): SearchFight => ({
          slug: fightSlug(b.red, b.blue, e.date),
          date: e.date,
          ...splitName(e.event),
          weightClass: toWeightClass(b.weightClass),
          red: keep(b.redId, b.red),
          blue: keep(b.blueId, b.blue),
          modelRed: b.modelRed ?? undefined,
          result: b.result,
        }),
      ),
    );
  return { fighters, fights: [...next, ...past] };
}

export const search = searchIndex();

// Every fight with a page, for the sitemap.
export const fightPages = [
  ...upcoming.map((b) => ({ slug: b.slug, updated: nextCard.updated })),
  ...listed.flatMap((e) => e.bouts.map((b) => ({ slug: b.slug, updated: e.date }))).reverse(),
];

function total(cards: AccuracyPoint[]) {
  const sum = (key: "model" | "market" | "fights") => cards.reduce((all, c) => all + c[key], 0);
  const n = sum("fights");
  return { n, right: sum("model"), modelPct: (sum("model") / n) * 100, marketPct: (sum("market") / n) * 100 };
}

function toSeason(year: string): Season {
  const { n, modelPct, marketPct } = total(events.filter((e) => e.date.startsWith(year)).map(toPoint));
  return { year, n, modelPct, marketPct };
}

// Whole percents, like the ones on the site. Nobody gets more than 90%.
const BANDS = [[50, 59], [60, 69], [70, 79], [80, 90]];
const scored = events.flatMap((e) => e.bouts.map(readPastBout)).filter((b) => b.scored);

function toBand([from, to]: number[]): Band {
  const picks = scored.filter(({ model }) => model && model.pct >= from && model.pct <= to);
  return { from, to, right: picks.filter((b) => b.model?.side === b.winner).length, fights: picks.length };
}

// How our picks do when the betting favorite is the same fighter, and when it isn't.
function versusOdds(): VersusOdds {
  const won = (picks: typeof scored) => picks.filter((b) => b.model?.side === b.winner).length;
  const same = scored.filter((b) => b.model?.side === b.market?.side);
  const different = scored.filter((b) => b.model?.side !== b.market?.side);
  const odds = different.reduce((sum, { model, market }) => sum + (model && market ? market[model.side] : 0), 0);
  return {
    same: { right: won(same), fights: same.length },
    different: { right: won(different), fights: different.length, odds: odds / different.length },
  };
}

export const accuracy: Accuracy = {
  cards: events.slice(-CHART_CARDS).map(toPoint),
  seasons: [...new Set(events.map((e) => e.date.slice(0, 4)))].map(toSeason),
  bands: BANDS.map(toBand),
  tested: total(events.map(toPoint)),
  versus: versusOdds(),
  backtest: events.some((e) => !e.live),
};

export const numbers: Numbers = numbersFile;
