"""Every UFC fight, and each fighter's stats going into a fight, built only from earlier fights.

data/history/fights.csv     one row per fight, keyed by the ufcstats fight id
data/history/fighters.csv   one row per fighter, keyed by the ufcstats fighter id
data/history/odds.csv       market odds the Kaggle dataset doesn't have, keyed by fight id

pre_fight_stats() produces the same column names as ufc-master.csv (R_avg_TD_landed, ...).
Training and the weekly predictions both call it, so the definitions always match.
"""
import re
from pathlib import Path

import numpy as np
import pandas as pd

from mma.features import add_stats

HISTORY_DIR = Path(__file__).resolve().parents[1] / "data" / "history"
FIGHTS_PATH = HISTORY_DIR / "fights.csv"
FIGHTERS_PATH = HISTORY_DIR / "fighters.csv"
ODDS_PATH = HISTORY_DIR / "odds.csv"

# Per-corner totals of one fight. Each exists as r_* and b_*.
TOTALS = ["kd", "sig_landed", "sig_att", "td_landed", "td_att", "sub_att"]
FIGHT_COLUMNS = (
    ["fight_id", "event_id", "event", "date", "card_order",   # card_order: 0 = main event
     "red_id", "red", "blue_id", "blue", "result",
     "weight_class", "title_bout", "scheduled_rounds", "method", "round", "time", "minutes"]
    + [f"{c}_{t}" for c in "rb" for t in TOTALS]
)
FIGHTER_COLUMNS = ["fighter_id", "fighter", "height_cm", "reach_cm", "weight_lbs", "stance", "dob"]


# ---------- parsing shared by the backfill and the weekly scraper ----------

def clean(text):
    return re.sub(r"\s+", " ", str(text)).strip()


def landed_of(text):
    """'7 of 13' -> (7, 13)"""
    m = re.match(r"(\d+) of (\d+)$", clean(text))
    return (int(m[1]), int(m[2])) if m else (np.nan, np.nan)


def to_cm(text):
    """5' 11" or 71" -> centimetres"""
    m = re.match(r"(?:(\d+)' ?)?(\d+(?:\.\d+)?)\"", clean(text))
    return round((int(m[1] or 0) * 12 + float(m[2])) * 2.54, 2) if m else np.nan


def fight_minutes(round_, time, time_format):
    """Minutes fought. time_format is like '3 Rnd (5-5-5)' or '1 Rnd + OT (12-3)'."""
    mins, secs = (int(x) for x in clean(time).split(":"))
    lengths = re.search(r"\(([\d-]+)\)", clean(time_format))
    earlier = [int(x) for x in lengths[1].split("-")][: int(round_) - 1] if lengths else []
    return round(sum(earlier) + mins + secs / 60, 3)


def weight_class_of(title):
    """'UFC Interim Lightweight Title Bout' -> 'Lightweight'"""
    m = re.search(r"(Women's )?(Straw|Fly|Bantam|Feather|Light Heavy|Light|Welter|Middle|Heavy)weight|Catch ?weight|Open ?weight",
                  clean(title), re.I)
    return m[0] if m else clean(title)


# ---------- storage ----------

def load_fights():
    return pd.read_csv(FIGHTS_PATH, parse_dates=["date"])


def load_fighters():
    return pd.read_csv(FIGHTERS_PATH, parse_dates=["dob"])


def merge_new(old, new, key):
    """Rows of `new` whose key isn't in `old` yet, appended. Returns (frame, number added)."""
    new = new.drop_duplicates(key)
    added = new[~new[key].isin(old[key])]
    return (old if added.empty else pd.concat([old, added], ignore_index=True)), len(added)


def save_fights(fights):
    if fights["fight_id"].duplicated().any():
        raise ValueError("duplicate fights, not saving")
    HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    fights[FIGHT_COLUMNS].sort_values(["date", "event_id", "card_order"]).to_csv(FIGHTS_PATH, index=False)


def save_fighters(fighters):
    if fighters["fighter_id"].duplicated().any():
        raise ValueError("duplicate fighters, not saving")
    HISTORY_DIR.mkdir(parents=True, exist_ok=True)
    fighters[FIGHTER_COLUMNS].sort_values("fighter_id").to_csv(FIGHTERS_PATH, index=False)


# ---------- features ----------

def _streak(won):
    """Wins in a row going into each fight. `won` is True/False, or None for a no contest."""
    out, run = [], 0
    for w in won:
        out.append(run)
        if w is not None:
            run = run + 1 if w else 0
    return out


def pre_fight_stats(fights, fighters):
    """Add R_* and B_* stats to every row of `fights`, counting only fights on earlier dates.

    Upcoming bouts work too: give them an empty `result` and empty totals. Averages are
    NaN for a fighter with no earlier UFC fight. Definitions follow ufcstats.com:
      avg_SIG_STR_landed  significant strikes landed per minute
      avg_SIG_STR_pct     landed / attempted, 0-1
      avg_TD_landed       takedowns landed per 15 minutes
      avg_TD_pct          landed / attempted, 0-1 (0 if none attempted)
      avg_SUB_ATT         submissions attempted per 15 minutes
    Only UFC fights count. ufcstats.com and ufc-master.csv also count Contender Series fights,
    so their numbers differ a little for fighters who came through that show.
    """
    sides = []
    for corner, me, letter in (("R_", "red", "r"), ("B_", "blue", "b")):
        side = fights[["fight_id", "date", "result", "method", "round", "minutes"]].copy()
        side["corner"], side["fighter_id"] = corner, fights[f"{me}_id"]
        for t in TOTALS:
            side[t] = fights[f"{letter}_{t}"]
        side["win"] = (side["result"] == me).astype(int)
        side["loss"] = side["result"].isin({"red", "blue"} - {me}).astype(int)
        sides.append(side)
    long = pd.concat(sides, ignore_index=True).sort_values(["fighter_id", "date", "fight_id"], kind="stable")

    long["rounds"] = long["round"]
    long["ko_win"] = long["win"] * (long["method"] == "KO/TKO")
    long["sub_win"] = long["win"] * (long["method"] == "Submission")
    # a few 1990s fights have no strike totals, so their minutes don't count toward averages
    long["stat_minutes"] = long["minutes"].where(long["sig_att"].notna())

    sums = ["win", "loss", "rounds", "ko_win", "sub_win", "stat_minutes"] + TOTALS
    by = long.groupby("fighter_id", sort=False)
    career = long[sums].fillna(0).groupby(long["fighter_id"], sort=False).cumsum() - long[sums].fillna(0)
    decided = long["result"].map({"red": 1, "blue": 1, "draw": 1})
    won = [None if pd.isna(d) else bool(w) for d, w in zip(decided, long["win"])]
    long["won"] = pd.Series(won, index=long.index, dtype=object)
    long["streak"] = by["won"].transform(_streak)

    minutes = career["stat_minutes"].where(career["stat_minutes"] > 0)

    def pct(landed, attempted):
        return (career[landed] / career[attempted].where(career[attempted] > 0)).fillna(0).where(minutes.notna())

    stats = pd.DataFrame({
        "wins": career["win"], "losses": career["loss"], "current_win_streak": long["streak"].astype(int),
        "total_rounds_fought": career["rounds"],
        "win_by_KO/TKO": career["ko_win"], "win_by_Submission": career["sub_win"],
        "avg_SIG_STR_landed": career["sig_landed"] / minutes, "avg_SIG_STR_pct": pct("sig_landed", "sig_att"),
        "avg_TD_landed": career["td_landed"] / minutes * 15, "avg_TD_pct": pct("td_landed", "td_att"),
        "avg_SUB_ATT": career["sub_att"] / minutes * 15,
    })

    bio = long[["fighter_id"]].merge(fighters, on="fighter_id", how="left").set_index(long.index)
    stats["Height_cms"], stats["Reach_cms"] = bio["height_cm"], bio["reach_cm"]
    stats["age"] = np.floor((long["date"] - bio["dob"]).dt.days / 365.25)

    out = fights.copy()
    for corner in ("R_", "B_"):
        mine = long["corner"] == corner
        side = stats[mine].set_index(long.loc[mine, "fight_id"]).reindex(fights["fight_id"])
        out[[corner + c for c in stats.columns]] = side.to_numpy()
    out["R_fighter"], out["B_fighter"] = fights["red"], fights["blue"]
    out["no_of_rounds"] = fights["scheduled_rounds"]
    out["Winner"] = fights["result"].map({"red": "Red", "blue": "Blue"})
    return add_stats(out) if add_stats else out
