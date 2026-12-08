"""Load the historical fights and turn betting odds into probabilities."""
import os

import numpy as np
import pandas as pd


def load_history(csv_path=None):
    """Read ufc-master.csv. Downloads it with kagglehub if no path is given."""
    if csv_path is None:
        import kagglehub
        csv_path = os.path.join(kagglehub.dataset_download("mdabbert/ultimate-ufc-dataset"), "ufc-master.csv")
    df = pd.read_csv(csv_path)
    df["date"] = pd.to_datetime(df["date"])
    return df


def implied_prob(odds):
    """American odds -> implied probability (still includes the bookmaker's cut)."""
    odds = np.asarray(odds, dtype=float)
    with np.errstate(divide="ignore", invalid="ignore"):
        return np.where(odds < 0, -odds / (-odds + 100), 100 / (odds + 100))


def market_p_red(r_odds, b_odds):
    """Chance red wins according to the odds, with the bookmaker's cut removed."""
    p_r, p_b = implied_prob(r_odds), implied_prob(b_odds)
    return p_r / (p_r + p_b)


def fights_with_odds(df):
    """Fights with a clear winner and odds for both fighters, plus market_p_red and red_won."""
    fights = df[df["Winner"].isin(["Red", "Blue"])].dropna(subset=["R_odds", "B_odds"]).copy()
    fights["market_p_red"] = market_p_red(fights["R_odds"], fights["B_odds"])
    fights["red_won"] = (fights["Winner"] == "Red").astype(int)
    return fights
