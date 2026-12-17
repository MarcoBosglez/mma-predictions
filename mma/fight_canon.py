"""Fight Canon (github.com/jadevit/fight-canon-db, MIT licence): an open database of pro MMA fights that puts together
Sherdog, ufcstats and other sites and is updated every day. ufcstats.com only has UFC fights, this has the rest.

It's one 186 MB file, data/raw/fight-canon/canon.db. When the copy here is more than 5 days old a new one is
downloaded, so the weekly job always has last week's fights.

    python -m mma.fight_canon        # download it now
"""
import os
import sqlite3
import time
from contextlib import closing
from functools import lru_cache
from pathlib import Path

import pandas as pd
import requests

from mma.data import name_key

PATH = Path(__file__).resolve().parents[1] / "data" / "raw" / "fight-canon" / "canon.db"
URL = "https://github.com/jadevit/fight-canon-db/releases/latest/download/canon.db"
MAX_DAYS = 5


def download():
    """Get the newest copy. The old one is only replaced once the new one is complete and opens."""
    PATH.parent.mkdir(parents=True, exist_ok=True)
    new = PATH.with_suffix(".new")
    with requests.get(URL, stream=True, timeout=60) as page:
        page.raise_for_status()
        with open(new, "wb") as file:
            for piece in page.iter_content(1 << 20):
                file.write(piece)
    with closing(sqlite3.connect(new)) as db:
        n = db.execute("SELECT COUNT(*) FROM fights").fetchone()[0]
    if n < 300_000:
        raise ValueError(f"the new copy only has {n} fights")
    os.replace(new, PATH)


def update():
    """Download a new copy if this one is old. Without internet, keep using the old one."""
    if PATH.exists() and time.time() - PATH.stat().st_mtime < MAX_DAYS * 86400:
        return
    try:
        download()
    except (requests.RequestException, sqlite3.Error, ValueError, OSError) as e:
        if not PATH.exists():
            raise
        print(f"Couldn't update the pro records, using the copy from {time.strftime('%Y-%m-%d', time.localtime(PATH.stat().st_mtime))}: {e}")


def _find(db, fighter_id, name, dob):
    """Their ids in here: by ufcstats id, and by name and birth date, because someone new can be missing or in it twice."""
    found = {i for i, in db.execute("SELECT fighter_id FROM fighter_aliases WHERE source = 'ufcstats' AND source_id = ?", [fighter_id])}
    if pd.notna(dob):
        born_that_day = db.execute("SELECT fighter_id, name FROM fighters WHERE dob = ?", [f"{dob:%Y-%m-%d}"])
        found |= {i for i, other in born_that_day if name_key(other) == name_key(name)}
    return sorted(found)


@lru_cache(maxsize=None)
def career(fighter_id, name, dob):
    """Every pro fight of one fighter, newest first. result: W, L, D or NC."""
    with closing(sqlite3.connect(PATH)) as db:
        here = _find(db, fighter_id, name, dob)
        fights = pd.read_sql(f"""
            SELECT e.date, e.name AS event, o.name AS opponent, me.result, f.method, f.end_round AS round, f.weight_class, self.sex
            FROM fight_participants me JOIN fighters self ON self.fighter_id = me.fighter_id
            JOIN fights f USING (fight_id) JOIN events e USING (event_id)
            JOIN fight_participants them ON them.fight_id = f.fight_id AND them.corner != me.corner
            JOIN fighters o ON o.fighter_id = them.fighter_id
            WHERE me.fighter_id IN ({", ".join("?" * len(here))}) AND e.date IS NOT NULL AND COALESCE(f.bout_type, 'pro') = 'pro'
            ORDER BY e.date DESC, f.fight_id DESC""", db, params=here)
    fights["date"] = pd.to_datetime(fights["date"])
    return fights


if __name__ == "__main__":
    download()
