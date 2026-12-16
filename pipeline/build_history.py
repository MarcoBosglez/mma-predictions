"""Build data/history/ once, with every UFC fight since 1993.

    python -m pipeline.build_history

Downloads a public CSV mirror of ufcstats.com (github.com/Greco1899/scrape_ufc_stats)
instead of opening 9,000 fight pages. The mirror has names but no fighter ids, so the few
names it can't settle (two fighters called Bruno Silva, renamed fighters) are looked up
on ufcstats.com. After this, pipeline.update_history only adds what's new.
"""
import io

import pandas as pd
import requests

from mma.history import (FIGHTERS_PATH, FIGHTS_PATH, TOTALS, clean, fight_minutes, landed_of, save_fighters,
                         save_fights, to_cm, weight_class_of)
from pipeline import scrape_ufcstats as ufcstats

MIRROR = "https://raw.githubusercontent.com/Greco1899/scrape_ufc_stats/main/"
RESULTS = {"W/L": "red", "L/W": "blue", "D/D": "draw", "NC/NC": "nc"}


def read(name):
    resp = requests.get(f"{MIRROR}{name}.csv", timeout=120)
    resp.raise_for_status()
    frame = pd.read_csv(io.StringIO(resp.content.decode("utf-8")), dtype=str, keep_default_na=False)
    return frame.apply(lambda col: col.map(clean))


def mirror_fights():
    results, rounds, events = read("ufc_fight_results"), read("ufc_fight_stats"), read("ufc_event_details")
    # renamed events are listed under both names; the one in the events file is current
    results = results[results["EVENT"].isin(events["EVENT"])].drop_duplicates("URL")
    results = results.merge(events[["EVENT", "URL", "DATE"]].rename(columns={"URL": "EVENT_URL"}), on="EVENT")

    per_round = pd.DataFrame({"EVENT": rounds["EVENT"], "BOUT": rounds["BOUT"], "FIGHTER": rounds["FIGHTER"]})
    for col, names in (("SIG.STR.", ("sig_landed", "sig_att")), ("TD", ("td_landed", "td_att"))):
        pairs = rounds[col].map(landed_of)
        per_round[names[0]], per_round[names[1]] = pairs.str[0], pairs.str[1]
    per_round["kd"] = pd.to_numeric(rounds["KD"], errors="coerce")
    per_round["sub_att"] = pd.to_numeric(rounds["SUB.ATT"], errors="coerce")
    totals = per_round.groupby(["EVENT", "BOUT", "FIGHTER"])[TOTALS].sum(min_count=1)

    names = results["BOUT"].str.split(" vs. ", n=1)
    fights = pd.DataFrame({
        "fight_id": results["URL"].map(ufcstats.id_of), "event_id": results["EVENT_URL"].map(ufcstats.id_of),
        "event": results["EVENT"], "date": pd.to_datetime(results["DATE"], format="%B %d, %Y"),
        "card_order": results.groupby("EVENT").cumcount(),   # the mirror lists the main event first
        "red": names.str[0], "blue": names.str[1], "result": results["OUTCOME"].map(RESULTS),
        "weight_class": results["WEIGHTCLASS"].map(weight_class_of),
        "title_bout": results["WEIGHTCLASS"].str.contains("Title"),
        "scheduled_rounds": pd.to_numeric(results["TIME FORMAT"].str.extract(r"^(\d+)")[0]),
        "method": results["METHOD"], "round": results["ROUND"].astype(int), "time": results["TIME"],
        "minutes": [fight_minutes(*r) for r in zip(results["ROUND"], results["TIME"], results["TIME FORMAT"])],
    })
    for c, side in (("r", "red"), ("b", "blue")):
        key = pd.MultiIndex.from_arrays([results["EVENT"], results["BOUT"], fights[side]])
        fights[[f"{c}_{t}" for t in TOTALS]] = totals.reindex(key).to_numpy()
    return fights


def mirror_fighters():
    t = read("ufc_fighter_tott")
    return pd.DataFrame({
        "fighter_id": t["URL"].map(ufcstats.id_of), "fighter": t["FIGHTER"],
        "height_cm": t["HEIGHT"].map(to_cm), "reach_cm": t["REACH"].map(to_cm),
        "weight_lbs": pd.to_numeric(t["WEIGHT"].str.extract(r"(\d+)")[0]),
        "stance": t["STANCE"].replace("", None), "dob": pd.to_datetime(t["DOB"], format="%b %d, %Y", errors="coerce"),
    })


def add_fighter_ids(fights, fighters, site):
    """Fill red_id and blue_id. Returns fighters, plus anyone only found on ufcstats.com."""
    unique = fighters.drop_duplicates("fighter", keep=False).set_index("fighter")["fighter_id"]
    fights["red_id"], fights["blue_id"] = fights["red"].map(unique), fights["blue"].map(unique)
    todo = fights[fights["red_id"].isna() | fights["blue_id"].isna()]
    print(f"{len(todo)} fights with a name the mirror can't settle, checking them on ufcstats.com")
    for i, row in todo.iterrows():
        page = ufcstats.fight(site, row["fight_id"], row)
        fights.loc[i, ["red_id", "blue_id"]] = page["red_id"], page["blue_id"]

    known = set(fighters["fighter_id"])
    missing = sorted((set(fights["red_id"]) | set(fights["blue_id"])) - known)
    extra = [ufcstats.fighter(site, fid)[0] for fid in missing]
    return pd.concat([fighters, pd.DataFrame(extra)], ignore_index=True) if extra else fighters


def main():
    fights, fighters = mirror_fights(), mirror_fighters()
    with ufcstats.Browser() as site:
        fighters = add_fighter_ids(fights, fighters, site)
    save_fights(fights)
    save_fighters(fighters)
    print(f"{len(fights)} fights up to {fights['date'].max().date()} -> {FIGHTS_PATH}")
    print(f"{len(fighters)} fighters -> {FIGHTERS_PATH}")


if __name__ == "__main__":
    main()
