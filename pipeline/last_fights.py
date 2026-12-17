"""Each fighter's last five pro fights before a date: against whom, how it ended, and the opponent's ranking that night.

UFC fights come from data/history/ and their rankings from rankings.py. The rest of the career comes from Fight Canon
(mma/fight_canon.py). If that can't be downloaded, only UFC fights show up.
"""
import re
import sqlite3
from functools import lru_cache

import pandas as pd
import requests

from mma import fight_canon
from mma.history import WEIGHT_CLASS
from pipeline.rankings import UNKNOWN, load_ranks

COUNT = 5
RESULTS = {"W": "win", "L": "loss", "D": "draw", "NC": "nc"}
RANKINGS_BEGAN = pd.Timestamp("2013-02-16")


def how_it_ended(method):
    """ufcstats' 'Decision - Split' and Sherdog's 'Decision (Split)' -> 'sd'. 'dec' when nobody wrote down which kind."""
    method = str(method).lower()
    if "ko" in method or "k.o" in method:
        return "ko"
    if "submis" in method or "choke" in method:
        return "sub"
    if "dq" in method or "disqual" in method:
        return "dq"
    if "decision" in method:
        return "sd" if "split" in method else "md" if "majority" in method else "ud" if re.search("unan|unam", method) else "dec"
    return "other"


def weight_class(text, sex):
    """'175lb Catchweight' -> 'Catchweight'. None for the ones the UFC doesn't have, like atomweight."""
    found = WEIGHT_CLASS.search(str(text))
    if not found:
        return None
    return f"Women's {found[0]}" if sex == "F" and re.fullmatch("(Straw|Fly|Bantam|Feather)weight", found[0]) else found[0]


@lru_cache(maxsize=1)
def _canon_ready():
    try:
        fight_canon.update()
        return True
    except (requests.RequestException, sqlite3.Error, ValueError, OSError) as e:
        print(f"No Fight Canon, so the last five only have UFC fights: {e}")
        return False


def _in_ufc(fights, ranks, fighter_id):
    mine = fights[(fights["red_id"] == fighter_id) | (fights["blue_id"] == fighter_id)]
    is_red = mine["red_id"] == fighter_id
    them = mine["blue_id"].where(is_red, mine["red_id"])
    rank = [ranks.get(key, UNKNOWN) for key in zip(mine["fight_id"], them)]
    won = (mine["result"] == "red") == is_red
    return pd.DataFrame({
        "date": mine["date"], "event": mine["event"], "opponent": mine["blue"].where(is_red, mine["red"]),
        "result": mine["result"].where(mine["result"].isin(["draw", "nc"]), won.map({True: "win", False: "loss"})),
        "method": mine["method"], "round": mine["round"], "weight_class": mine["weight_class"], "sex": None, "ufc": True, "rank": rank,
    })


def _outside_ufc(ufc_dates, fighter_id, name, dob):
    """The rest of their career. Both sites can be a day apart on when a UFC fight was, so those are compared by date."""
    career = fight_canon.career(fighter_id, name, dob)
    same = [any(abs((day - known).days) <= 1 for known in ufc_dates) for day in career["date"]]
    career = career[~pd.Series(same, index=career.index, dtype=bool)]
    return career.assign(result=career["result"].map(RESULTS), ufc=False, rank=UNKNOWN).dropna(subset=["result"])


def rank_lookup(fights):
    ranks = load_ranks(fights)
    return dict(zip(zip(ranks["fight_id"], ranks["fighter_id"]), ranks["rank"]))


def last_fights(fights, ranks, fighter, date):
    """The last five before `date`, newest first. ranks: from rank_lookup. fighter: a row with fighter_id, fighter and dob.

    `rank` is the opponent's: 1 to 15, 0 for the champion, None when they weren't ranked. It's left out when nobody knows.
    """
    career = _in_ufc(fights, ranks, fighter["fighter_id"])
    if _canon_ready():
        others = _outside_ufc(list(career["date"]), fighter["fighter_id"], fighter["fighter"], fighter["dob"])
        career = pd.concat([career.astype(object), others.astype(object)])
    career = career[(career["date"] < date) & career["result"].notna()].sort_values("date", ascending=False, kind="stable")
    out = []
    for f in career.head(COUNT).itertuples(index=False):
        fight = {
            "date": f"{f.date:%Y-%m-%d}", "event": re.split(r": | - ", f.event)[0], "ufc": bool(f.ufc), "opponent": f.opponent,
            "result": f.result, "method": how_it_ended(f.method), "round": None if pd.isna(f.round) else int(f.round),
            "weight_class": weight_class(f.weight_class, f.sex),
        }
        if f.ufc and f.rank != UNKNOWN and f.date >= RANKINGS_BEGAN:
            fight["rank"] = None if pd.isna(f.rank) else int(f.rank)
        out.append(fight)
    return out
