"""Add UFC events finished since the last run to data/history/.

    python -m pipeline.update_history

Events and fights already saved are skipped by their ufcstats id, so running it twice, or
in a week with no UFC event, adds nothing and leaves the files untouched.
"""
import pandas as pd

from mma.history import (FIGHTERS_PATH, FIGHTS_PATH, load_fighters, load_fights, merge_new, save_fighters,
                         save_fights)
from pipeline import scrape_ufcstats as ufcstats


def update(site):
    """Returns how many fights were added."""
    if not FIGHTS_PATH.exists() or not FIGHTERS_PATH.exists():
        raise SystemExit("No history yet. Run this once first: python -m pipeline.build_history")
    fights, fighters = load_fights(), load_fighters()
    known_fights, known_events = set(fights["fight_id"]), set(fights["event_id"])

    new_fights, new_fighters = [], {}
    for event in ufcstats.completed_events(site):
        if event["event_id"] in known_events:
            continue
        bouts = ufcstats.event_bouts(site, event["event_id"])
        if not bouts or not all(b["done"] for b in bouts):
            print(f"{event['event']}: results aren't complete yet, trying again next run")
            continue
        for order, bout in enumerate(bouts):
            if bout["fight_id"] in known_fights:
                continue
            row = ufcstats.fight(site, bout["fight_id"], event)
            row["card_order"] = order
            row["weight_class"] = bout["weight_class"]   # titles like "UFC BMF Title Bout" don't name it
            new_fights.append(row)
            for fid in (row["red_id"], row["blue_id"]):
                if fid not in new_fighters:
                    new_fighters[fid] = ufcstats.fighter(site, fid)[0]
        print(f"new event: {event['event']} ({event['date']:%Y-%m-%d}), {len(bouts)} fights")

    if not new_fights:
        print("No new results since last run.")
        return 0
    fights, added = merge_new(fights, pd.DataFrame(new_fights), "fight_id")
    fighters = upsert_fighters(fighters, list(new_fighters.values()))
    save_fighters(fighters)
    save_fights(fights)
    return added


def upsert_fighters(fighters, bios):
    """Add new fighters and refresh known ones (ufcstats fills in reach and birth dates later)."""
    if not bios:
        return fighters
    fresh = pd.DataFrame(bios)
    kept = fighters[~fighters["fighter_id"].isin(fresh["fighter_id"])]
    return pd.concat([kept, fresh], ignore_index=True)


if __name__ == "__main__":
    with ufcstats.Browser() as browser:
        print(update(browser), "fights added")
