"""Market odds and rankings for past fights that the datasets don't have, from ufc.com's event pages.

    python -m pipeline.odds_history

Kaggle has odds up to March 28, 2026, and rankings.py has rankings up to October 10. Later events are read once each
and saved in data/history/odds.csv and ranks.csv, so an event that's already there is never opened again.
"""
import pandas as pd

from mma.history import HISTORY_DIR, ODDS_PATH, load_fights
from pipeline import scrape_ufc as ufc
from pipeline.photos import save_photos
from pipeline.rankings import load_ranks, ranks_on_page, save_ranks

KAGGLE_ENDS = pd.Timestamp("2026-03-28")
COLUMNS = ["event_id", "fight_id", "R_odds", "B_odds"]


def load_odds():
    return pd.read_csv(ODDS_PATH) if ODDS_PATH.exists() else pd.DataFrame(columns=COLUMNS)


def update_past_cards():
    """Read every finished event that isn't in odds.csv or ranks.csv yet."""
    odds, fights = load_odds(), load_fights()
    ranks = load_ranks(fights)
    have_odds, have_ranks = set(odds["event_id"]), set(ranks["event_id"])
    todo = fights[(fights["date"] > KAGGLE_ENDS) & ~fights["event_id"].isin(have_odds & have_ranks)]
    for (date, event_id, name), card in todo.groupby(["date", "event_id", "event"]):
        matches = ufc.past_card(name, date, card)
        if event_id not in have_ranks:
            ranks = pd.concat([ranks, ranks_on_page(card, matches)], ignore_index=True)
            save_ranks(ranks)
            print(f"rankings for {name}: {len(matches)} of {len(card)} fights")
        if event_id in have_odds:
            continue
        found = {i: (red["odds"], blue["odds"]) for i, (red, blue) in matches.items() if red["odds"] and blue["odds"]}
        print(f"odds for {name}: {len(found)} of {len(card)} fights")
        # fights without odds are saved too, empty, so the event isn't tried every week
        rows = [(event_id, fid, *found.get(fid, (None, None))) for fid in card["fight_id"]]
        new = pd.DataFrame(rows, columns=COLUMNS)
        odds = new if odds.empty else pd.concat([odds, new], ignore_index=True)
        HISTORY_DIR.mkdir(parents=True, exist_ok=True)
        odds.to_csv(ODDS_PATH, index=False)   # after each event, so a stopped run keeps its progress
        save_photos(card, matches)            # same page, so the site's past cards get their photos too


if __name__ == "__main__":
    update_past_cards()
