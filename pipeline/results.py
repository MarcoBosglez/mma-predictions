"""Past cards for the website: what the model and the market picked, and who won.

    python -m pipeline.results --backtest    # once, or after changing the models

web/data/results.json has one entry per event, keyed by its ufcstats id:
  live: true   predictions published before the event (web/data/cards/), scored by the weekly job
  live: false  backtest: a model trained on fights up to 2022, run on events from 2023 on
Scored events are never changed or added twice. A live card replaces its own backtest.
"""
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

from mma.data import add_odds, fights_with_odds, load_history, market_p_red
from mma.features import add_diff_features
from mma.history import load_fighters, load_fights, pre_fight_stats
from mma.models import FightModels
from pipeline.odds_history import load_odds

DATA_DIR = Path(__file__).resolve().parents[1] / "web" / "data"
RESULTS_PATH = DATA_DIR / "results.json"
CARDS_DIR = DATA_DIR / "cards"
LAST_TRAINING_YEAR = 2022

METHODS = {"KO/TKO": "ko", "TKO - Doctor's Stoppage": "ko", "Submission": "sub", "Decision - Unanimous": "ud",
           "Decision - Split": "sd", "Decision - Majority": "md", "DQ": "dq"}


def training_data(kaggle):
    """Every fight with odds, a winner and both fighters' stats. Odds: Kaggle first, then ufc.com."""
    fights = add_odds(pre_fight_stats(load_fights(), load_fighters()), kaggle)
    extra = load_odds().set_index("fight_id")
    for col in ("R_odds", "B_odds"):
        fights[col] = fights[col].fillna(fights["fight_id"].map(extra[col]).astype(float))
    return add_diff_features(fights_with_odds(fights))


def score_bout(fight, p_red, market_red):
    """One past fight for the site. p_red and market_red are chances from 0 to 1."""
    red_won = fight["result"] == "red"
    model_red, market_is_red = p_red >= 0.5, market_red >= 0.5
    return {
        "order": int(fight["card_order"]),
        "winner": fight["red"] if red_won else fight["blue"], "loser": fight["blue"] if red_won else fight["red"],
        "modelPickedWinner": bool(model_red == red_won), "modelPct": round(100 * max(p_red, 1 - p_red)),
        "marketPickedWinner": bool(market_is_red == red_won),
        "marketPct": round(100 * max(market_red, 1 - market_red)),
        "upset": bool(model_red != market_is_red),    # the model went against the market
        "method": METHODS.get(fight["method"], "other"), "round": int(fight["round"]),
    }


def score_event(fights, chances, live):
    """chances: {fight_id: (model's P(red), market's P(red))}. Draws and no contests don't count."""
    fights = fights[fights["fight_id"].isin(list(chances)) & fights["result"].isin(["red", "blue"])]
    if fights.empty:
        return None
    fights = fights.sort_values("card_order")
    first, won = fights.iloc[0], (fights["result"] == "red").to_numpy()
    p = np.array([chances[i] for i in fights["fight_id"]], dtype=float).clip(0.001, 0.999)
    loss = -np.log(np.where(won[:, None], p, 1 - p)).mean(axis=0)
    return {
        "eventId": first["event_id"], "title": first["event"].split(": ", 1)[-1], "date": f"{first['date']:%Y-%m-%d}",
        "live": live, "logLossModel": round(float(loss[0]), 3), "logLossMarket": round(float(loss[1]), 3),
        "bouts": [score_bout(f, *chances[f["fight_id"]]) for _, f in fights.iterrows()],
    }


def load_results():
    return json.loads(RESULTS_PATH.read_text(encoding="utf-8"))["events"] if RESULTS_PATH.exists() else []


def save_results(events):
    """Write results.json if it changed. Returns True if it did."""
    events = sorted(events, key=lambda e: (e["date"], e["eventId"]))
    if len({e["eventId"] for e in events}) != len(events):
        raise ValueError("duplicate events, not saving")
    # one event per line: small file, readable diffs
    lines = ",\n".join(json.dumps(e, ensure_ascii=False, allow_nan=False) for e in events)
    text = '{"events": [\n' + lines + "\n]}\n"
    if RESULTS_PATH.exists() and RESULTS_PATH.read_text(encoding="utf-8") == text:
        return False
    RESULTS_PATH.parent.mkdir(parents=True, exist_ok=True)
    RESULTS_PATH.write_text(text, encoding="utf-8", newline="\n")
    return True


def backtest():
    data = training_data(load_history())
    train = data[data["date"].dt.year <= LAST_TRAINING_YEAR]
    test = data[data["date"].dt.year > LAST_TRAINING_YEAR]
    model_red = FightModels().fit(train).predict(test)["stats_odds"]
    chances = dict(zip(test["fight_id"], zip(model_red, test["market_p_red"])))
    events = {e["eventId"]: e for e in load_results() if e["live"]}
    for event_id, card in test.groupby("event_id"):
        if event_id not in events:
            events[event_id] = score_event(card, chances, live=False)
    save_results([e for e in events.values() if e])
    print(f"{len(events)} events, {len(test)} fights -> {RESULTS_PATH}")


def score_live_cards():
    """Score published cards whose event is over. Returns how many were added."""
    events = {e["eventId"]: e for e in load_results()}
    fights, added = load_fights(), 0
    for path in sorted(CARDS_DIR.glob("*.json")):
        card = json.loads(path.read_text(encoding="utf-8"))
        event_id = card["event_id"]
        finished = fights[fights["event_id"] == event_id]
        if finished.empty or events.get(event_id, {}).get("live"):
            continue
        chances = {}
        for f in card["fights"]:
            # a fight only counts if both sides had a number before the event
            if f["prediction"] and f["odds"]:
                market = float(market_p_red(f["odds"]["red"], f["odds"]["blue"]))
                chances[f["fight_id"]] = (f["prediction"]["p_red"], market)
        # ufcstats can list the corners the other way round once the fight is over
        card_red = {f["fight_id"]: f["red"]["fighter_id"] for f in card["fights"]}
        for fid, red_id in zip(finished["fight_id"], finished["red_id"]):
            if fid in chances and card_red[fid] != red_id:
                chances[fid] = tuple(1 - p for p in chances[fid])
        scored = score_event(finished, chances, live=True)
        if scored:
            events[event_id] = scored
            added += 1
            right = sum(b["modelPickedWinner"] for b in scored["bouts"])
            print(f"scored {card['event']}: {right} of {len(scored['bouts'])} right")
    if added:
        save_results(list(events.values()))
    return added


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--backtest", action="store_true", required=True)
    ap.parse_args()
    backtest()
