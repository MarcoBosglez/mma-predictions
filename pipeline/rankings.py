"""What each fighter was ranked on the night of every UFC fight since the rankings began in February 2013.

  up to October 10, 2026  nlbair/ufc-data, an open dataset (CC BY 4.0), downloaded once
  after that              ufc.com's event pages, which keep the rankings from that night. They're the same pages
                          odds_history.py opens once per event.

Saved in data/history/ranks.csv, one row per fighter and fight. rank: 1 to 15, 0 for the champion, empty when they
weren't ranked, -1 when the fight wasn't found on ufc.com.
"""
from pathlib import Path

import pandas as pd
import requests

from mma.history import HISTORY_DIR

RANKS_PATH = HISTORY_DIR / "ranks.csv"
DATASET_PATH = Path(__file__).resolve().parents[1] / "data" / "raw" / "nlbair-ufc-data" / "ufc_all_fights_wide.csv"
DATASET_URL = "https://raw.githubusercontent.com/nlbair/ufc-data/main/data/ufc_all_fights_wide.csv"
CHAMPION, UNKNOWN = 0, -1
COLUMNS = ["event_id", "fight_id", "fighter_id", "rank"]


def _from_dataset(fights):
    if not DATASET_PATH.exists():
        page = requests.get(DATASET_URL, timeout=60)
        page.raise_for_status()
        DATASET_PATH.parent.mkdir(parents=True, exist_ok=True)
        DATASET_PATH.write_bytes(page.content)
    data = pd.read_csv(DATASET_PATH, usecols=["fight_id", "f1_id", "f1_rank", "f2_id", "f2_rank"])
    data = data.merge(fights[["event_id", "fight_id", "red_id", "blue_id"]], on="fight_id")
    # ufcstats can give a fighter a new id later, so one match is enough to know who is who
    same_order = (data["f1_id"] == data["red_id"]) | (data["f2_id"] == data["blue_id"])
    red = data.assign(fighter_id=data["red_id"], rank=data["f1_rank"].where(same_order, data["f2_rank"]))
    blue = data.assign(fighter_id=data["blue_id"], rank=data["f2_rank"].where(same_order, data["f1_rank"]))
    return pd.concat([red, blue])[COLUMNS].sort_values(COLUMNS[:3])


def save_ranks(ranks):
    ranks.astype({"rank": "Int64"}).to_csv(RANKS_PATH, index=False)


def load_ranks(fights):
    """The whole table. Starts it from the dataset the first time."""
    if not RANKS_PATH.exists():
        save_ranks(_from_dataset(fights))
    return pd.read_csv(RANKS_PATH)


def ranks_on_page(card, matches):
    """One event's rows. matches: {fight_id: (ufc.com red, ufc.com blue)} from scrape_ufc.past_card."""
    rows = []
    for f in card.itertuples(index=False):
        for fighter_id, seen in zip((f.red_id, f.blue_id), matches.get(f.fight_id, (None, None))):
            rank = UNKNOWN if seen is None else CHAMPION if seen["champion"] else seen["rank"]
            rows.append((f.event_id, f.fight_id, fighter_id, rank))
    return pd.DataFrame(rows, columns=COLUMNS)
