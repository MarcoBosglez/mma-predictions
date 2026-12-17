"""Train the site's model, or print the accuracy of every model.

    python -m pipeline.train                             # train the site's model on every fight and save it
    python -m pipeline.train --evaluate                  # the class models and the site's: train 2010-2022, test 2023+
    python -m pipeline.train --evaluate --kaggle-stats   # the notebook's original table
    python -m pipeline.train --evaluate --csv path/to/ufc-master.csv

Fighter stats come from data/history/ (see pipeline.build_history). The Kaggle dataset only
supplies odds (ufc.com covers the fights after March 2026): from 2019-2020 on, many of its "pre-fight" averages were collected after the fight.
"""
import argparse
from pathlib import Path

import joblib
import numpy as np

from mma.data import fights_with_odds, load_history
from mma.features import add_diff_features
from mma.history import load_fighters, load_fights
from mma.markov import simulate_many
from mma.models import FightModels
from mma.site_model import SiteModel
from pipeline.results import training_data

MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "fight_models.joblib"


def retrain():
    """Train the site's model on every finished fight and save it. The weekly job does this before each new card."""
    model = SiteModel().fit(load_fights(), load_fighters())
    # fights only get added, so fewer than last time means something is missing from data/history/
    if MODEL_PATH.exists() and model.trained_on < (before := joblib.load(MODEL_PATH).trained_on):
        print(f"Kept the saved model: it learned from {before} fights, and now there are only {model.trained_on}")
        return
    MODEL_PATH.parent.mkdir(exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    print(f"{type(model).__name__} trained on {model.trained_on} fights -> {MODEL_PATH}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=None)
    ap.add_argument("--evaluate", action="store_true")
    ap.add_argument("--kaggle-stats", action="store_true", help="the notebook's stats, only with --evaluate")
    args = ap.parse_args()
    if args.kaggle_stats and not args.evaluate:
        ap.error("--kaggle-stats is only for --evaluate: live predictions use our own stats")

    if args.evaluate:
        kaggle = load_history(args.csv)
        data = add_diff_features(fights_with_odds(kaggle)) if args.kaggle_stats else training_data(kaggle)
        train = data[data["date"].dt.year <= 2022]
        test = data[data["date"].dt.year >= 2023]
        models = FightModels().fit(train)
        preds = models.predict(test)
        preds["markov_chain"] = [simulate_many(row, seed=i)[0] for i, (_, row) in enumerate(test.iterrows())]
        if not args.kaggle_stats:
            fights, fighters = load_fights(), load_fighters()
            site = SiteModel().fit(fights[fights["date"].dt.year <= 2022], fighters)
            preds["site_model"] = site.predict(fights, fighters, test["fight_id"])["p_red"].loc[test["fight_id"]].values
        y = test["red_won"].values
        print(f"train {len(train)} fights, test {len(test)} fights")
        print(f"{'always pick red':22s} {np.mean(y == 1):.1%}")
        for name in preds.columns:
            print(f"{name:22s} {np.mean((preds[name].values >= 0.5) == y):.1%}")
        return

    retrain()


if __name__ == "__main__":
    main()
