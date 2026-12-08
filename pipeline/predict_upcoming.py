"""Weekly job: next UFC card + odds -> predictions -> web/public/predictions.json.

Run locally:  python -m pipeline.predict_upcoming
The GitHub Action runs the same command every week and commits the JSON,
which makes Vercel redeploy the site.
"""
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import pandas as pd

from mma.data import market_p_red
from mma.features import add_diff_features
from mma.markov import simulate_many
from pipeline.fetch_odds import fetch_upcoming_odds
from pipeline import scrape_ufcstats as ufc

ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT / "models" / "fight_models.joblib"
OUT_PATH = ROOT / "web" / "public" / "predictions.json"


def same_name(a, b):
    # TODO: names differ between sites (accents, "Jr.", nicknames). Add a better matcher.
    return a.lower().replace(".", "").strip() == b.lower().replace(".", "").strip()


def build_rows(bouts, odds):
    """One row per bout with the same columns as ufc-master.csv (R_*, B_*, R_odds, B_odds, no_of_rounds)."""
    rows = []
    for bout in bouts:
        match = next((o for o in odds if {same_name(bout["red"], o["fighter_a"]), same_name(bout["blue"], o["fighter_b"])} == {True}
                      or {same_name(bout["red"], o["fighter_b"]), same_name(bout["blue"], o["fighter_a"])} == {True}), None)
        if match is None:
            continue   # no odds yet, skip
        red_is_a = same_name(bout["red"], match["fighter_a"])
        row = {"R_fighter": bout["red"], "B_fighter": bout["blue"], "weight_class": bout["weight_class"],
               "no_of_rounds": bout["rounds"],
               "R_odds": match["odds_a"] if red_is_a else match["odds_b"],
               "B_odds": match["odds_b"] if red_is_a else match["odds_a"]}
        for corner, url in (("R_", bout["red_url"]), ("B_", bout["blue_url"])):
            row.update({corner + k: v for k, v in ufc.fighter_stats(url).items()})
        rows.append(row)
    frame = pd.DataFrame(rows)
    frame["market_p_red"] = market_p_red(frame["R_odds"], frame["B_odds"])
    return add_diff_features(frame)


def main():
    event = ufc.next_event()
    bouts = ufc.event_bouts(event["url"])
    frame = build_rows(bouts, fetch_upcoming_odds())

    models = joblib.load(MODEL_PATH)
    preds = models.predict(frame)

    fights = []
    for i, (idx, row) in enumerate(frame.iterrows()):
        p_red_sim, outcomes = simulate_many(row, seed=i)
        p = preds.loc[idx]
        fights.append({
            "red": row["R_fighter"], "blue": row["B_fighter"], "weight_class": row["weight_class"],
            "odds": {"red": int(row["R_odds"]), "blue": int(row["B_odds"])},
            "prediction": {"pick": "red" if p["stats_odds"] >= 0.5 else "blue",
                           "p_red": round(float(p["stats_odds"]), 3)},          # headline: stats + odds
            "other_models": {"stats_only": round(float(p["logistic_regression"]), 3),
                             "decision_tree": round(float(p["decision_tree"]), 3),
                             "betting_market": round(float(p["betting_market"]), 3),
                             "markov_chain": round(p_red_sim, 3)},
            "markov_outcomes": {k: round(v, 3) for k, v in sorted(outcomes.items())},
        })

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps({
        "event": event["name"], "date": event["date"],
        "updated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "fights": fights,
    }, indent=2))
    print(f"{len(fights)} fights -> {OUT_PATH}")


if __name__ == "__main__":
    try:
        from dotenv import load_dotenv
        load_dotenv()
    except ImportError:
        pass
    main()
