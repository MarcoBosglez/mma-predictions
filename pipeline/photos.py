"""Photo, flag and country of every fighter on the site's past cards, linked from ufc.com.

    python -m pipeline.photos     # once: opens the ufc.com page of each 2026 event

Saved in web/data/fighters.json, keyed by the ufcstats fighter id. Only the links are kept.
After that, the weekly job adds each finished event from the page it already opens for the odds.
"""
import json
from pathlib import Path

from mma.history import load_fights
from pipeline import scrape_ufc as ufc

FIGHTERS_JSON = Path(__file__).resolve().parents[1] / "web" / "data" / "fighters.json"
SINCE = "2026-01-01"   # the site lists past cards from here on
FIELDS = ("last_name", "country", "flag", "photo")


def load_photos():
    return json.loads(FIGHTERS_JSON.read_text(encoding="utf-8")) if FIGHTERS_JSON.exists() else {}


def save_photos(fights, matches):
    """Add the fighters of one event. matches: {fight_id: (ufc.com red, ufc.com blue)}.

    Everyone on the card gets an entry, even with nothing found, so the event isn't opened again.
    """
    saved = load_photos()
    for f in fights.itertuples():
        for fid, found in zip((f.red_id, f.blue_id), matches.get(f.fight_id, ({}, {}))):
            before = saved.get(fid, {})
            saved[fid] = {k: found.get(k) or before.get(k) for k in FIELDS}
    # one fighter per line: small file, readable diffs
    lines = ",\n".join(f"{json.dumps(i)}: {json.dumps(saved[i], ensure_ascii=False)}" for i in sorted(saved))
    FIGHTERS_JSON.write_text("{\n" + lines + "\n}\n", encoding="utf-8", newline="\n")


def main():
    fights = load_fights()
    fights = fights[fights["date"] >= SINCE]
    for (date, _, name), card in fights.groupby(["date", "event_id", "event"]):   # oldest first, so the newest photo stays
        if {*card["red_id"], *card["blue_id"]} <= load_photos().keys():
            continue
        matches = ufc.past_card(name, date, card)
        save_photos(card, matches)
        print(f"{name}: {len(matches)} of {len(card)} fights found", flush=True)
    saved = load_photos()
    print(f"{len(saved)} fighters, {sum(bool(p['photo']) for p in saved.values())} with a photo")


if __name__ == "__main__":
    main()
