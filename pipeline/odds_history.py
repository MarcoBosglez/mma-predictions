"""Market odds for past fights that the Kaggle dataset doesn't have, from ufc.com's event pages.

    python -m pipeline.odds_history

Kaggle covers fights up to March 28, 2026. Later events are read once each and saved in
data/history/odds.csv, so an event that's already there is never opened again.
"""
import re

import pandas as pd
import requests

from mma.history import HISTORY_DIR, ODDS_PATH, load_fights
from pipeline import scrape_ufc as ufc

KAGGLE_ENDS = pd.Timestamp("2026-03-28")
COLUMNS = ["event_id", "fight_id", "R_odds", "B_odds"]


def load_odds():
    return pd.read_csv(ODDS_PATH) if ODDS_PATH.exists() else pd.DataFrame(columns=COLUMNS)


def event_paths(name, date):
    """Addresses the event could have on ufc.com."""
    numbered = re.match(r"UFC (\d+)", name)
    if numbered:
        return [f"/event/ufc-{numbered[1]}"]
    by_date = f"/event/ufc-fight-night-{date:%B-%d-%Y}".lower()
    by_name = "/event/" + re.sub(r"[^a-z0-9]+", "-", name.split(":")[0].lower()).strip("-")
    return [by_date, by_name] if "Fight Night" in name else [by_name, by_date]


def read_event(name, date, fights):
    """{fight_id: (red odds, blue odds)}"""
    for path in event_paths(name, date):
        try:
            card = ufc.parse_card(ufc.get(ufc.BASE + path).text)
        except requests.HTTPError:
            continue
        found = {}
        for f in fights.itertuples():
            match = ufc.match_bout(f.red, f.blue, card)
            if match and match[0]["odds"] and match[1]["odds"]:
                found[f.fight_id] = (match[0]["odds"], match[1]["odds"])
        if found:
            return found
    return {}


def update_odds():
    """Read every finished event that isn't in odds.csv yet. Returns the whole table."""
    odds, fights = load_odds(), load_fights()
    todo = fights[(fights["date"] > KAGGLE_ENDS) & ~fights["event_id"].isin(odds["event_id"])]
    for (date, event_id, name), card in todo.groupby(["date", "event_id", "event"]):
        found = read_event(name, date, card)
        print(f"odds for {name}: {len(found)} of {len(card)} fights")
        # fights without odds are saved too, empty, so the event isn't tried every week
        rows = [(event_id, fid, *found.get(fid, (None, None))) for fid in card["fight_id"]]
        new = pd.DataFrame(rows, columns=COLUMNS)
        odds = new if odds.empty else pd.concat([odds, new], ignore_index=True)
        HISTORY_DIR.mkdir(parents=True, exist_ok=True)
        odds.to_csv(ODDS_PATH, index=False)   # after each event, so a stopped run keeps its progress
    return odds


if __name__ == "__main__":
    update_odds()
