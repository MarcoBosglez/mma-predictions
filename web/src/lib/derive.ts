import type { AccuracyPoint, AnyBout, Bout, MethodChances, PastBout, PastEvent, WinMethod } from "@/lib/data";

export type Side = "red" | "blue";
// modelOnly: the market hasn't posted the fight. noPick: the model has no
// earlier fight to go on for one of the two.
export type BoutKind = "agree" | "upset" | "flip" | "modelOnly" | "noPick";

// A chance split between the two corners, in whole percents.
export type Split = {
  red: number;
  blue: number;
  side: Side; // who it favors
  pct: number; // the favored side's share
};

// Model picks within this many points of 50 are coin flips.
const COIN_FLIP_MARGIN = 3;

function toSplit(redPct: number): Split {
  const red = Math.round(redPct);
  const blue = 100 - red;
  const side: Side = redPct >= 50 ? "red" : "blue";
  return { red, blue, side, pct: side === "red" ? red : blue };
}

export const isCoinFlip = (bout: Pick<Bout, "modelRed">) =>
  bout.modelRed !== undefined && Math.abs(bout.modelRed - 50) < COIN_FLIP_MARGIN;

export function readBout(bout: Pick<Bout, "modelRed" | "marketRed">) {
  const model = bout.modelRed === undefined ? null : toSplit(bout.modelRed);
  const market = bout.marketRed === undefined ? null : toSplit(bout.marketRed);

  let kind: BoutKind = "agree";
  if (!model || bout.modelRed === undefined) kind = "noPick";
  else if (isCoinFlip(bout)) kind = "flip";
  else if (!market) kind = "modelOnly";
  else if (model.side !== market.side) kind = "upset";

  return { model, market, kind };
}

export const WIN_METHODS: WinMethod[] = ["ko", "sub", "dec"];

// Whole percents that still add up to `total`, and never 0: anything can
// happen in a fight. Start everyone at 1, then give out the rest one point
// at a time to whoever is furthest below their exact chance.
function roundTo(total: number, chances: MethodChances): MethodChances {
  const whole: MethodChances = { ko: 1, sub: 1, dec: 1 };
  for (let left = total - 3; left > 0; left--) {
    const next = WIN_METHODS.reduce((a, b) => (chances[b] - whole[b] > chances[a] - whole[a] ? b : a));
    whole[next]++;
  }
  return whole;
}

// How the model thinks the fight ends: each corner's chance of winning by
// KO/TKO, submission and decision. The six add up to 100.
export function readMethods(bout: AnyBout) {
  const { model } = readBout(bout);
  if (!model || !bout.methods) return null;
  const chances = { red: roundTo(model.red, bout.methods.red), blue: roundTo(model.blue, bout.methods.blue) };
  const all = (["red", "blue"] as const).flatMap((side) =>
    WIN_METHODS.map((method) => ({ side, method, pct: chances[side][method], exact: bout.methods![side][method] })),
  );
  return {
    ...chances,
    likeliest: all.reduce((best, one) => (one.exact > best.exact ? one : best)),
    decision: chances.red.dec + chances.blue.dec,
  };
}

// A fight counts toward the score when somebody won and both the model
// and the market had a number for it.
export function readPastBout(bout: PastBout) {
  const read = readBout(bout);
  const winner: Side | null = bout.result === "red" || bout.result === "blue" ? bout.result : null;
  return { ...read, winner, scored: winner !== null && read.model !== null && read.market !== null };
}

// Whether the model called it. Undefined without a pick or a winner.
export function pickedRight(bout: PastBout) {
  const { model, winner } = readPastBout(bout);
  return model && winner ? model.side === winner : undefined;
}

export function scoreCard(bouts: PastBout[]) {
  const scored = bouts.map(readPastBout).filter((b) => b.scored);
  return {
    model: scored.filter((b) => b.model?.side === b.winner).length,
    market: scored.filter((b) => b.market?.side === b.winner).length,
    fights: scored.length,
  };
}

export type Verdict = "model" | "market" | "even";

function compare(model: number, market: number): Verdict {
  if (model === market) return "even";
  return model > market ? "model" : "market";
}

// Who gave the better chances. Lower log loss is better, hence the
// swapped arguments.
export const logLossVerdict = (event: PastEvent) => compare(event.logLossMarket, event.logLossModel);

export function readAccuracy(cards: AccuracyPoint[]) {
  const total = { model: 0, market: 0, fights: 0 };
  const points = cards.map((card) => {
    total.model += card.model;
    total.market += card.market;
    total.fights += card.fights;
    return {
      ...card,
      modelPct: (card.model / card.fights) * 100,
      marketPct: (card.market / card.fights) * 100,
      modelRunning: (total.model / total.fights) * 100,
      marketRunning: (total.market / total.fights) * 100,
      winner: compare(card.model, card.market),
    };
  });
  return { points, total, cardsWon: points.filter((p) => p.winner === "model").length };
}

export type AccuracyRow = ReturnType<typeof readAccuracy>["points"][number];

// One card's picks at a glance.
export function summarize(bouts: Pick<Bout, "modelRed" | "marketRed">[]) {
  const picked = bouts.map(readBout).filter((b) => b.model);
  return {
    picks: picked.length,
    averagePct: Math.round(picked.reduce((sum, b) => sum + (b.model?.pct ?? 0), 0) / Math.max(1, picked.length)),
    against: picked.filter((b) => b.kind === "upset").length,
  };
}

// Skips Jr. and the like.
export function lastName(name: string) {
  const words = name.split(" ").filter((word) => !/^(jr|sr|ii|iii|iv)\.?$/i.test(word));
  return words.at(-1) ?? name;
}
