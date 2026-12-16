import type { AccuracyPoint, Bout, PastBout, PastEvent } from "@/lib/data";

export type Side = "red" | "blue";
// modelOnly: the market hasn't posted the fight. noPick: the model has no
// UFC fights to go on for one of the two.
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

export function readBout(bout: Bout) {
  const model = bout.modelRed === undefined ? null : toSplit(bout.modelRed);
  const market = bout.marketRed === undefined ? null : toSplit(bout.marketRed);

  let kind: BoutKind = "agree";
  if (!model || bout.modelRed === undefined) kind = "noPick";
  else if (!market) kind = "modelOnly";
  else if (Math.abs(bout.modelRed - 50) < COIN_FLIP_MARGIN) kind = "flip";
  else if (model.side !== market.side) kind = "upset";

  // How far apart they are, and the fighter the model rates higher than
  // the market does.
  const diff = model && market ? model.red - market.red : null;
  const gap = diff === null ? null : { points: Math.abs(diff), side: (diff >= 0 ? "red" : "blue") as Side };

  return { model, market, kind, gap };
}

export function readPastBout(bout: PastBout) {
  const read = (won: boolean, pct: number) => ({ won, pick: won ? bout.winner : bout.loser, pct });
  return {
    model: read(bout.modelPickedWinner, bout.modelPct),
    market: read(bout.marketPickedWinner, bout.marketPct),
  };
}

export type Verdict = "model" | "market" | "even";

function compare(model: number, market: number): Verdict {
  if (model === market) return "even";
  return model > market ? "model" : "market";
}

export function readPastEvent(event: PastEvent) {
  const bouts = event.bouts.map((bout) => ({ bout, ...readPastBout(bout) }));
  return {
    bouts,
    modelRight: bouts.filter((b) => b.model.won).length,
    marketRight: bouts.filter((b) => b.market.won).length,
    // Lower log loss is better, hence the swapped arguments.
    verdict: compare(event.logLossMarket, event.logLossModel),
  };
}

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

// Skips Jr. and the like.
export function lastName(name: string) {
  const words = name.split(" ").filter((word) => !/^(jr|sr|ii|iii|iv)\.?$/i.test(word));
  return words.at(-1) ?? name;
}
