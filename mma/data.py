"""Load the historical fights and turn betting odds into probabilities."""
import os
import re
import unicodedata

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


def name_key(name):
    """'José Aldo Jr.' -> 'josealdo', to compare names between sites."""
    plain = unicodedata.normalize("NFKD", str(name)).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z]", "", re.sub(r"\b(jr|sr|ii|iii)\b", "", plain))


def add_odds(fights, odds_source):
    """Copy R_odds and B_odds from ufc-master.csv onto our own fights.

    Nobody fights twice on one date, so the date plus either fighter's name identifies the
    fight, even when the other name is spelled differently or the corners are swapped.
    """
    source = odds_source.dropna(subset=["R_odds", "B_odds"])
    lookup = {}
    for date, red, blue, r_odds, b_odds in zip(source["date"], source["R_fighter"], source["B_fighter"],
                                               source["R_odds"], source["B_odds"]):
        lookup[date, name_key(red)] = (r_odds, b_odds)    # (this fighter's odds, opponent's odds)
        lookup[date, name_key(blue)] = (b_odds, r_odds)
    out, rows = fights.copy(), []
    for date, red, blue in zip(fights["date"], fights["R_fighter"], fights["B_fighter"]):
        mine, theirs = lookup.get((date, name_key(red))), lookup.get((date, name_key(blue)))
        rows.append(mine or (theirs and theirs[::-1]) or (np.nan, np.nan))
    out[["R_odds", "B_odds"]] = np.array(rows, dtype=float)
    return out
