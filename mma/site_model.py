"""The model behind the site's picks. It never sees the betting odds: the site only shows them next to the pick.

    model = SiteModel().fit(fights, fighters)     # every finished fight, and the fighters' bios
    model.predict(fights, fighters, fight_ids)    # those fights; `fights` also has everything before them

predict returns a row per fight id it can predict: p_red, and each corner's chance of winning by KO/TKO, submission
and decision (red_ko, red_sub, red_dec, blue_ko...). Those six add up to 1. Fights where it has nothing
to go on for one of the two are left out.

get_ready(event, bouts) runs before a card is predicted, for anything the model wants to look up about it.

The site uses my own model, mma/private/model.py, which isn't in the public repo. Without that file
everything still runs, with BasicModel: what the class project had.
"""
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

from mma.features import FEATURES, add_diff_features
from mma.history import pre_fight_stats
from mma.markov import simulate_many
from mma.methods import METHODS, usual_methods, win_methods

FIRST_YEAR = 2010   # older fights list the winner first, so they'd only teach it to pick red


class BasicModel:
    """The class project's stats-only logistic regression, and its Markov chain simulator for how a fight ends."""

    def fit(self, fights, fighters):
        data = add_diff_features(pre_fight_stats(fights, fighters))
        data = data[data["Winner"].notna() & (data["date"].dt.year >= FIRST_YEAR)]
        self.scaler = StandardScaler().fit(data[FEATURES])
        self.win = LogisticRegression(max_iter=1000).fit(self.scaler.transform(data[FEATURES]), data["Winner"] == "Red")
        self.usual = usual_methods(fights)
        self.trained_on = len(data)
        return self

    def predict(self, fights, fighters, fight_ids):
        stats = pre_fight_stats(fights, fighters)
        data = add_diff_features(stats[stats["fight_id"].isin(fight_ids)]).set_index("fight_id")    # drops UFC debuts
        chances = self.win.predict_proba(self.scaler.transform(data[FEATURES]))[:, 1]
        rows = {}
        for (fight_id, row), p_red in zip(data.iterrows(), chances):
            _, outcomes = simulate_many(row, seed=int(fight_id[:8], 16))
            split = win_methods(row, outcomes, p_red, self.usual)
            rows[fight_id] = {"p_red": p_red, **{f"{c}_{m}": split[c][m] for c in ("red", "blue") for m in METHODS}}
        return pd.DataFrame(rows).T.loc[[i for i in fight_ids if i in rows]]


try:
    from mma.private.model import EnhancedModel as SiteModel, get_ready
except ModuleNotFoundError as e:
    if not (e.name or "").startswith("mma.private"):
        raise
    SiteModel = BasicModel

    def get_ready(event, bouts):
        pass
