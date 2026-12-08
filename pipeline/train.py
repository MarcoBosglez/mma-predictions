"""Train the models on historical fights and save them to models/fight_models.joblib.

    python -m pipeline.train                 # train on every fight, for live predictions
    python -m pipeline.train --evaluate      # notebook split: train 2010-2022, test 2023+
    python -m pipeline.train --csv path/to/ufc-master.csv
"""
import argparse
from pathlib import Path

import joblib
import numpy as np

from mma.data import fights_with_odds, load_history
from mma.features import add_diff_features
from mma.markov import simulate_many
from mma.models import FightModels

MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "fight_models.joblib"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--csv", default=None)
    ap.add_argument("--evaluate", action="store_true")
    args = ap.parse_args()

    data = add_diff_features(fights_with_odds(load_history(args.csv)))

    if args.evaluate:
        train = data[data["date"].dt.year <= 2022]
        test = data[data["date"].dt.year >= 2023]
        models = FightModels().fit(train)
        preds = models.predict(test)
        preds["markov_chain"] = [simulate_many(row, seed=i)[0] for i, (_, row) in enumerate(test.iterrows())]
        y = test["red_won"].values
        print(f"train {len(train)} fights, test {len(test)} fights")
        print(f"{'always pick red':22s} {np.mean(y == 1):.1%}")
        for name in preds.columns:
            print(f"{name:22s} {np.mean((preds[name].values >= 0.5) == y):.1%}")
        return

    models = FightModels().fit(data)
    MODEL_PATH.parent.mkdir(exist_ok=True)
    joblib.dump(models, MODEL_PATH)
    print(f"Trained on {len(data)} fights -> {MODEL_PATH}")


if __name__ == "__main__":
    main()
