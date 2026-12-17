"""Weekly job: new results + the next UFC card -> predictions -> web/data/predictions.json.

    python -m pipeline.predict_upcoming
    python -m pipeline.predict_upcoming --fight-night     the same, but only from the day before a card to the day after

1. Adds events finished since the last run to data/history/ and scores the predictions made for them.
   Then the model is trained again with them (not with --fight-night, so it stays the same during a card's week).
2. Reads the next card on ufcstats.com, and the pages of fighters it hasn't read for this card yet.
3. Reads photos, flags, rankings and odds on ufc.com.
4. Predicts every fight from stats alone (the odds are only shown next to the pick) and writes predictions.json, plus a
   copy in web/data/cards/ that stays after the event. If nothing changed since the last run, no file is touched.

Picks can change until the first fight starts, never after. The day after a card it stays on the site with its winners,
and the next one takes its place on Monday.
"""
import argparse
import json
import os
import sys
from datetime import datetime, timezone

import joblib
import pandas as pd

from mma.features import NEEDED_COLUMNS
from mma.history import FIGHT_COLUMNS, load_fighters, load_fights, pre_fight_stats
from mma.site_model import card_predicted, get_ready
from pipeline import scrape_ufc as ufc
from pipeline import scrape_ufcstats as ufcstats
from pipeline.details import none_if_nan, ufc_numbers, win_methods
from pipeline.fetch_odds import fetch_upcoming_odds
from pipeline.last_fights import last_fights, rank_lookup
from pipeline.odds_history import update_past_cards
from pipeline.results import CARDS_DIR, DATA_DIR, score_live_cards
from pipeline.train import MODEL_PATH, retrain
from pipeline.update_history import update, upsert_fighters

OUT_PATH = DATA_DIR / "predictions.json"
NUMBERS_PATH = DATA_DIR / "numbers.json"
NO_CARD = 3     # exit code of --fight-night when there's no card, so weekly.cmd doesn't publish anything
STATS = ("record", "sig_str_landed_per_min", "sig_str_accuracy_pct", "sig_str_absorbed_per_min", "sig_str_defense_pct",
         "td_per_15_min", "td_accuracy_pct", "td_defense_pct", "sub_att_per_15_min")


def card_on_site(today):
    """(event id, days until it) of the card on the site, negative once it's over. (None, None) without one."""
    if not OUT_PATH.exists():
        return None, None
    card = json.loads(OUT_PATH.read_text(encoding="utf-8"))
    return card["event_id"], (pd.Timestamp(card["date"]) - today).days


def already_read(event):
    """Fighters read in an earlier run for this same card: {fighter_id: corner}.

    Their stats can't change before the event, so their pages aren't opened again.
    """
    if not OUT_PATH.exists():
        return {}
    last = json.loads(OUT_PATH.read_text(encoding="utf-8"))
    if last["event_id"] != event["event_id"]:
        return {}
    corners = {f[c]["fighter_id"]: f[c] for f in last["fights"] for c in ("red", "blue")}
    # ufcstats fills in missing measurements later, so keep checking those
    return {i: c for i, c in corners.items() if c["height_cm"] and c["reach_cm"] and c["dob"]}


def scrape(today, next_card):
    """Everything needed from ufcstats.com: (event, bouts, {fighter_id: (bio, career stats)}, earlier).

    next_card: False to only read new results.
    """
    with ufcstats.Browser() as site:
        print(update(site), "fights added to the history")
        if not next_card:
            return None, [], {}, {}
        event = next((e for e in ufcstats.upcoming_events(site) if e["date"] >= today), None)
        bouts = ufcstats.event_bouts(site, event["event_id"]) if event else []
        earlier = already_read(event) if event else {}
        fighters = {}
        for fid in sorted({b[c] for b in bouts for c in ("red_id", "blue_id")}):
            if fid in earlier:
                c = earlier[fid]
                bio = {"fighter_id": fid, "fighter": c["name"], "height_cm": c["height_cm"], "reach_cm": c["reach_cm"],
                       "weight_lbs": None, "stance": c["stance"], "dob": pd.Timestamp(c["dob"])}
                fighters[fid] = (bio, {k: c[k] for k in STATS})
            else:
                fighters[fid] = ufcstats.fighter(site, fid)[:2]
        print(f"{len(set(fighters) - set(earlier))} fighter pages read, {len(set(fighters) & set(earlier))} already had")
    return event, bouts, fighters, earlier


def bout_odds(bout, ufc_bout, api_bouts):
    """{'red', 'blue', 'source'} in American odds, or None if nobody has posted them yet."""
    match = ufc.match_bout(bout["red"], bout["blue"], api_bouts)
    if match:
        return {"red": match[0]["odds"], "blue": match[1]["odds"], "source": "the-odds-api"}
    if ufc_bout and ufc_bout[0]["odds"] and ufc_bout[1]["odds"]:
        return {"red": ufc_bout[0]["odds"], "blue": ufc_bout[1]["odds"], "source": "ufc.com"}
    return None


def api_odds():
    """The Odds API, averaged over many bookmakers. Optional: without a key, ufc.com's odds are used."""
    if not os.environ.get("ODDS_API_KEY"):
        print("No ODDS_API_KEY, using the odds shown on ufc.com")
        return []
    return [{"red": {"name": o["fighter_a"], "odds": o["odds_a"]},
             "blue": {"name": o["fighter_b"], "odds": o["odds_b"]}, "segment": None} for o in fetch_upcoming_odds()]


def with_history(event, bouts, fighters):
    """(every earlier fight plus this card, everyone's bios), what the model predicts from."""
    upcoming = pd.DataFrame(bouts).reindex(columns=FIGHT_COLUMNS)
    upcoming["date"], upcoming["event_id"] = event["date"], event["event_id"]
    history = load_fights()
    history = history[history["date"] < event["date"]]
    fights = pd.concat([history.astype(object), upcoming.astype(object)], ignore_index=True).infer_objects()
    fights["date"] = pd.to_datetime(fights["date"])
    return fights, upsert_fighters(load_fighters(), [bio for bio, _ in fighters.values()])


def debuting(row):
    """The fighters with no earlier UFC fight."""
    return [row[c + "fighter"] for c in ("R_", "B_") if pd.isna(row[c + "avg_SIG_STR_landed"])]


def why_not(row):
    """Why the model has no prediction for a fight: {'reason', 'fighters'}."""
    if debuting(row):
        return {"reason": "debut", "fighters": debuting(row)}
    missing = [row[c + "fighter"] for c in ("R_", "B_") if row[[n for n in NEEDED_COLUMNS if n.startswith(c)]].isna().any()]
    return {"reason": "missing_stats", "fighters": missing}


def predict(fights, bios, ids):
    """{fight_id: the prediction part of the JSON}. `ids` are the card's fights, `fights` also has the history."""
    stats = pre_fight_stats(fights, bios).set_index("fight_id").loc[ids]
    out = {i: {"debuts": debuting(row), "prediction": None, "no_prediction": why_not(row)} for i, row in stats.iterrows()}
    for i, p in joblib.load(MODEL_PATH).predict(fights, bios, ids).iterrows():
        out[i] = {
            "debuts": out[i]["debuts"],
            "prediction": {"pick": "red" if p["p_red"] >= 0.5 else "blue", "p_red": round(float(p["p_red"]), 4)},
            "win_methods": win_methods(p),
        }
    return out


def main_event_photo(fid, info, earlier):
    """The large photo, looked up once per event."""
    if earlier.get(fid, {}).get("photo_large"):
        return earlier[fid]["photo_large"]
    return ufc.large_photo(info["profile"]) if info and info["profile"] else None


def corner_json(bout, corner, fighters, info, career, last_five):
    fid = bout[f"{corner}_id"]
    bio, stats = fighters[fid]
    # ufcstats says 0% when nobody ever tried: "no takedown defense" and "never needed it" aren't the same
    stats = {k: None if k.endswith("_pct") and not v and career[k] is None else v for k, v in stats.items()}
    info = info or {}
    return {
        "name": bout[corner], "last_name": info.get("last_name"), "fighter_id": fid,
        "country": info.get("country"), "flag": info.get("flag"), "photo": info.get("photo"), "photo_large": None,
        "rank": info.get("rank"), "champion": info.get("champion", False),
        "height_cm": none_if_nan(bio["height_cm"]), "reach_cm": none_if_nan(bio["reach_cm"]), "stance": bio["stance"],
        "dob": None if pd.isna(bio["dob"]) else bio["dob"].strftime("%Y-%m-%d"), **stats,
        "ufc_record": career["ufc_record"], "last_fights": last_five,
    }


def write_if_changed(path, data):
    """Write JSON unless the file already says the same thing (ignoring updated_at)."""
    if path.exists():
        old = json.loads(path.read_text(encoding="utf-8"))
        old.pop("updated_at", None)
        if old == data:
            return False
    path.parent.mkdir(parents=True, exist_ok=True)
    stamped = {"updated_at": datetime.now().astimezone().isoformat(timespec="seconds"), **data}
    path.write_text(json.dumps(stamped, indent=2, ensure_ascii=False, allow_nan=False) + "\n", encoding="utf-8")
    return True


def save_numbers():
    """The counts on the site's About page."""
    fights = load_fights()
    write_if_changed(NUMBERS_PATH, {
        "fights": len(fights), "fighters": len({*fights["red_id"], *fights["blue_id"]}),
        "events": fights["event_id"].nunique(), "since": f"{fights['date'].min():%Y-%m-%d}",
        "trained_on": joblib.load(MODEL_PATH).trained_on,
    })


def main(fight_night=False):
    today = pd.Timestamp(datetime.now().date())
    on_site, days = card_on_site(today)
    if fight_night and days not in (-1, 0, 1):
        print("No card this weekend.")
        sys.exit(NO_CARD)
    show_winners = days == -1 and today.day_name() != "Monday"
    event, bouts, fighters, earlier = scrape(today, next_card=not show_winners)
    if days == 0 and event and event["event_id"] != on_site:
        show_winners = True     # it's still fight night, but ufcstats already has the results
    update_past_cards()
    score_live_cards()
    if not fight_night:
        retrain()
    save_numbers()
    if show_winners:
        print("The card that just ended stays on the site until Monday, with its winners.")
        return
    if not bouts:
        print("No upcoming card announced.")
        return
    ufc_bouts, starts = ufc.card(event["date"])
    # without a start time, the day of the card counts as started
    if datetime.now(timezone.utc) >= starts if starts else event["date"] <= today:
        print("The first fight has started, so the picks stay as they are.")
        return
    api_bouts = api_odds()
    get_ready(event, bouts)
    on_ufc = {b["fight_id"]: ufc.match_bout(b["red"], b["blue"], ufc_bouts) for b in bouts}
    for b in bouts:
        if ufc_bouts and not on_ufc[b["fight_id"]]:
            print(f"not found on ufc.com: {b['red']} vs {b['blue']}")
    odds = {b["fight_id"]: bout_odds(b, on_ufc[b["fight_id"]], api_bouts) for b in bouts}
    history, bios = with_history(event, bouts, fighters)
    preds = predict(history, bios, [b["fight_id"] for b in bouts])

    # ufc.com's order (main event first); ufcstats doesn't keep the undercard in order
    ranks = rank_lookup(history)
    order = [(u["red"]["name"], u["blue"]["name"]) for u in ufc_bouts]
    fights = []
    for i, b in enumerate(bouts):
        red, blue, segment = on_ufc[b["fight_id"]] or (None, None, None)
        pair = (red["name"], blue["name"]) if red else None
        place = next((n for n, names in enumerate(order) if pair in (names, names[::-1])), len(order) + i)
        fights.append((place, {
            "fight_id": b["fight_id"], "weight_class": b["weight_class"], "title_bout": b["title_bout"],
            "rounds": b["scheduled_rounds"], "segment": segment,
            **{c: corner_json(b, c, fighters, info, ufc_numbers(history, b[f"{c}_id"], event["date"]),
                              last_fights(history, ranks, fighters[b[f"{c}_id"]][0], event["date"]))
               for c, info in (("red", red), ("blue", blue))},
            "odds": odds[b["fight_id"]], **preds[b["fight_id"]],
        }))
    fights = [f for _, f in sorted(fights, key=lambda x: x[0])]
    for corner in ("red", "blue"):
        c = fights[0][corner]
        match = on_ufc[fights[0]["fight_id"]]
        c["photo_large"] = main_event_photo(c["fighter_id"], match and match[corner == "blue"], earlier)
    data = {"event_id": event["event_id"], "event": event["event"], "date": f"{event['date']:%Y-%m-%d}",
            "location": event["location"], "fights": fights}
    card_predicted(data)

    changed = write_if_changed(OUT_PATH, data)
    write_if_changed(CARDS_DIR / f"{data['date']}-{event['event_id']}.json", data)
    predicted = sum(f["prediction"] is not None for f in fights)
    print(f"{event['event']} ({data['date']}): {predicted} of {len(fights)} fights predicted,",
          "updated" if changed else "nothing changed since the last run")


if __name__ == "__main__":
    try:
        from dotenv import load_dotenv
        load_dotenv()
    except ImportError:
        pass
    ap = argparse.ArgumentParser()
    ap.add_argument("--fight-night", action="store_true")
    main(**vars(ap.parse_args()))
