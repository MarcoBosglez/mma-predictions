"""Past cards for the website: what the model and the market picked, and who won.

    python -m pipeline.results --backtest    # once, or after changing the models

web/data/results.json has one entry per event, keyed by its ufcstats id:
  live: true   predictions published before the event (web/data/cards/), scored by the weekly job
  live: false  backtest: events from 2023 on, each one predicted by a model that only learned from the fights before
               it. That's what the weekly job does since December 2026: it trains again before every card
Each event has its whole card. Only fights with a winner, the model's number and the market's
number count toward the score: the site shows the rest without a right or wrong.
pipeline/details.py keeps what each fight's own page shows.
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
from mma.site_model import SiteModel
from pipeline.details import add_last_fights, backtest_details, live_details, load_details, save_details
from pipeline.last_fights import how_it_ended
from pipeline.odds_history import load_odds

DATA_DIR = Path(__file__).resolve().parents[1] / "web" / "data"
RESULTS_PATH = DATA_DIR / "results.json"
CARDS_DIR = DATA_DIR / "cards"
FIRST_BACKTEST_YEAR = 2023


def fights_and_odds(kaggle):
    """Every fight with both fighters' stats and the market's odds, where known. Odds: Kaggle first, then ufc.com."""
    fights = add_odds(pre_fight_stats(load_fights(), load_fighters()), kaggle)
    extra = load_odds().set_index("fight_id")
    for col in ("R_odds", "B_odds"):
        fights[col] = fights[col].fillna(fights["fight_id"].map(extra[col]).astype(float))
    fights["market_p_red"] = market_p_red(fights["R_odds"], fights["B_odds"])
    return fights


def training_data(kaggle):
    """For the class project's models: the fights with odds, a winner and both fighters' stats."""
    return add_diff_features(fights_with_odds(fights_and_odds(kaggle)))


def percent(p):
    """4 decimals, so a 49.997% stays on its side of 50 when the site rounds it."""
    return None if pd.isna(p) else round(100 * float(p), 4)


def past_bout(fight, p_red, market_red, debuts):
    """One past fight for the site. p_red and market_red are red's chances from 0 to 1, or NaN."""
    return {
        "id": fight["fight_id"], "order": int(fight["card_order"]),
        "red": fight["red"], "redId": fight["red_id"], "blue": fight["blue"], "blueId": fight["blue_id"],
        "result": fight["result"], "weightClass": fight["weight_class"], "titleBout": bool(fight["title_bout"]),
        "modelRed": percent(p_red), "marketRed": percent(market_red), "debuts": debuts,
        "method": how_it_ended(fight["method"]), "round": int(fight["round"]), "time": fight["time"],
    }


def score_event(fights, chances, debuts, live):
    """One past event for the site, or None if no fight can be scored.

    chances: {fight_id: (model's P(red), market's P(red))}, NaN where there's no number
    debuts:  {fight_id: names of the fighters with no earlier UFC fight}
    """
    fights = fights.sort_values("card_order")
    nothing = (np.nan, np.nan)
    p = np.array([chances.get(i, nothing) for i in fights["fight_id"]], dtype=float)
    scored = fights["result"].isin(["red", "blue"]).to_numpy() & ~np.isnan(p).any(axis=1)
    if not scored.any():
        return None
    won = (fights["result"] == "red").to_numpy()[scored]
    sure = p[scored].clip(0.001, 0.999)
    loss = -np.log(np.where(won[:, None], sure, 1 - sure)).mean(axis=0)
    first = fights.iloc[0]
    return {
        "eventId": first["event_id"], "event": first["event"], "date": f"{first['date']:%Y-%m-%d}",
        "live": live, "logLossModel": round(float(loss[0]), 3), "logLossMarket": round(float(loss[1]), 3),
        "bouts": [past_bout(f, *chances.get(f["fight_id"], nothing), debuts.get(f["fight_id"], []))
                  for _, f in fights.iterrows()],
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
    every_fight, fighters = load_fights(), load_fighters()
    fights = fights_and_odds(load_history())
    fights = fights[fights["date"].dt.year >= FIRST_BACKTEST_YEAR]

    predictions = SiteModel.predict_past(every_fight, fighters, fights["fight_id"])
    model_red = predictions["p_red"]
    chances = {i: (model_red.get(i, np.nan), market) for i, market in zip(fights["fight_id"], fights["market_p_red"])}
    debuts = {f["fight_id"]: [f[name] for name, corner in (("red", "R_"), ("blue", "B_"))
                              if pd.isna(f[corner + "avg_SIG_STR_landed"])] for _, f in fights.iterrows()}

    events = {e["eventId"]: e for e in load_results() if e["live"]}
    live = {b["id"] for e in events.values() for b in e["bouts"]}
    details = {**backtest_details(every_fight, fighters, predictions), **{i: d for i, d in load_details().items() if i in live}}
    save_details(add_last_fights(details, every_fight, fighters))
    for event_id, card in fights.groupby("event_id"):
        if event_id not in events:
            events[event_id] = score_event(card, chances, debuts, live=False)
    events = [e for e in events.values() if e]
    save_results(events)
    print(f"{len(events)} events, {sum(len(e['bouts']) for e in events)} fights -> {RESULTS_PATH}")


def score_live_cards():
    """Score published cards whose event is over. Returns how many were added."""
    events = {e["eventId"]: e for e in load_results()}
    fights, details, added = load_fights(), load_details(), 0
    for path in sorted(CARDS_DIR.glob("*.json")):
        card = json.loads(path.read_text(encoding="utf-8"))
        event_id = card["event_id"]
        finished = fights[fights["event_id"] == event_id]
        if finished.empty or events.get(event_id, {}).get("live"):
            continue
        chances, debuts = {}, {}
        for f in card["fights"]:
            model = f["prediction"]["p_red"] if f["prediction"] else np.nan
            market = float(market_p_red(f["odds"]["red"], f["odds"]["blue"])) if f["odds"] else np.nan
            chances[f["fight_id"]] = (model, market)
            debuts[f["fight_id"]] = f["debuts"]
        # ufcstats can list the corners the other way round once the fight is over
        card_red = {f["fight_id"]: f["red"]["fighter_id"] for f in card["fights"]}
        for fid, red_id in zip(finished["fight_id"], finished["red_id"]):
            if fid in chances and card_red[fid] != red_id:
                chances[fid] = tuple(1 - p for p in chances[fid])
        scored = score_event(finished, chances, debuts, live=True)
        if scored:
            red_ids = dict(zip(finished["fight_id"], finished["red_id"]))
            details.update({f["fight_id"]: live_details(f, red_ids[f["fight_id"]]) for f in card["fights"] if f["fight_id"] in red_ids})
            events[event_id] = scored
            added += 1
            counted = [b for b in scored["bouts"] if b["result"] in ("red", "blue")
                       and b["modelRed"] is not None and b["marketRed"] is not None]
            right = sum((b["modelRed"] >= 50) == (b["result"] == "red") for b in counted)
            print(f"scored {card['event']}: {right} of {len(counted)} right")
    if added:
        save_details(add_last_fights(details, fights, load_fighters()))
        save_results(list(events.values()))
    return added


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--backtest", action="store_true", required=True)
    ap.parse_args()
    backtest()
