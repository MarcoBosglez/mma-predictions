"""The class project's models: logistic regression, decision tree and stats + odds, same settings as the notebook.

The site doesn't use these, see mma/site_model.py. `python -m pipeline.train --evaluate` compares them.
"""
import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from .features import FEATURES


def market_logit(frame):
    m = np.clip(frame["market_p_red"].values, 1e-6, 1 - 1e-6)
    return np.log(m / (1 - m))   # market probability on the log-odds scale


class FightModels:
    """Fit once on historical fights, then predict the chance red wins for any frame with the same columns."""

    def fit(self, train):
        X_raw, y = train[FEATURES], train["red_won"].values
        self.scaler = StandardScaler().fit(X_raw)
        X = self._scaled(train)
        self.lr = LogisticRegression(max_iter=1000).fit(X, y)
        self.tree = DecisionTreeClassifier(max_depth=3, min_samples_leaf=50, random_state=42).fit(X_raw, y)
        self.lr_odds = LogisticRegression(max_iter=1000).fit(np.c_[X.values, market_logit(train)], y)
        return self

    def _scaled(self, frame):
        return pd.DataFrame(self.scaler.transform(frame[FEATURES]), columns=FEATURES, index=frame.index)

    def predict(self, frame):
        """Returns a DataFrame of P(red wins) per model. 'stats_odds' did best in the presentation."""
        X = self._scaled(frame)
        return pd.DataFrame({
            "stats_odds": self.lr_odds.predict_proba(np.c_[X.values, market_logit(frame)])[:, 1],
            "logistic_regression": self.lr.predict_proba(X)[:, 1],
            "decision_tree": self.tree.predict_proba(frame[FEATURES])[:, 1],
            "betting_market": frame["market_p_red"].values,
        }, index=frame.index)
