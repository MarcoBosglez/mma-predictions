"""Weekly job: new results + the next UFC card -> predictions -> web/data/predictions.json.

    python -m pipeline.predict_upcoming

1. Adds events finished since the last run to data/history/ and scores the predictions made for them.
2. Reads the next card on ufcstats.com, and the pages of fighters it hasn't read for this card yet.
3. Reads photos, flags, rankings and odds on ufc.com.
4. Predicts every fight and writes predictions.json, plus a copy in web/data/cards/ that stays
   after the event. If nothing changed since the last run, no file is touched.
"""
import json
import os
from datetime import datetime
from pathlib import Path

import joblib
import pandas as pd

from mma.data import market_p_red
from mma.features import NEEDED_COLUMNS, add_diff_features
from mma.history import FIGHT_COLUMNS, load_fighters, load_fights, pre_fight_stats
from mma.markov import simulate_many
from mma.methods import usual_methods, win_methods
from pipeline import scrape_ufc as ufc
from pipeline import scrape_ufcstats as ufcstats
from pipeline.fetch_odds import fetch_upcoming_odds
from pipeline.odds_history import update_odds
from pipeline.results import CARDS_DIR, DATA_DIR, score_live_cards
from pipeline.update_history import update, upsert_fighters

ROOT = Path(__file__).resolve().parents[1]
MODEL_PATH = ROOT / "models" / "fight_models.joblib"
OUT_PATH = DATA_DIR / "predictions.json"
NUMBERS_PATH = DATA_DIR / "numbers.json"
STATS = ("record", "sig_str_landed_per_min", "sig_str_accuracy_pct", "sig_str_absorbed_per_min", "sig_str_defense_pct",
         "td_per_15_min", "td_accuracy_pct", "td_defense_pct", "sub_att_per_15_min")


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


def scrape():
    """Everything needed from ufcstats.com: (event, bouts, {fighter_id: (bio, career stats)}, earlier)."""
    with ufcstats.Browser() as site:
        print(update(site), "fights added to the history")
        today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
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


def build_frame(event, bouts, fighters, odds):
    """One row per bout, with the columns the models were trained on."""
    upcoming = pd.DataFrame(bouts).reindex(columns=FIGHT_COLUMNS)
    upcoming["date"], upcoming["event_id"] = event["date"], event["event_id"]
    history = load_fights()
    history = history[history["date"] < event["date"]]
    both = pd.concat([history.astype(object), upcoming.astype(object)], ignore_index=True).infer_objects()
    both["date"] = pd.to_datetime(both["date"])
    bios = upsert_fighters(load_fighters(), [bio for bio, _ in fighters.values()])
    frame = pre_fight_stats(both, bios).iloc[len(history):].set_index("fight_id")
    frame["R_odds"] = pd.Series({i: o["red"] for i, o in odds.items() if o}, dtype=float)
    frame["B_odds"] = pd.Series({i: o["blue"] for i, o in odds.items() if o}, dtype=float)
    frame["market_p_red"] = market_p_red(frame["R_odds"], frame["B_odds"])
    return frame


def why_not(row):
    """Why a fight has no prediction: {'reason', 'fighters'}, or None if it can have one."""
    debuts = [row[c + "fighter"] for c in ("R_", "B_") if pd.isna(row[c + "avg_SIG_STR_landed"])]
    if debuts:
        return {"reason": "debut", "fighters": debuts}
    missing = [row[c + "fighter"] for c in ("R_", "B_") if row[[n for n in NEEDED_COLUMNS if n.startswith(c)]].isna().any()]
    return {"reason": "missing_stats", "fighters": missing} if missing else None


def predict(frame):
    """{fight_id: the prediction part of the JSON}"""
    models = joblib.load(MODEL_PATH)
    out = {i: {"prediction": None, "no_prediction": why_not(row)} for i, row in frame.iterrows()}
    ready = add_diff_features(frame)
    if ready.empty:
        return out
    # the stats + odds model needs a number; its answer is dropped below when there are no odds
    preds = models.predict(ready.assign(market_p_red=ready["market_p_red"].fillna(0.5)))
    usual = usual_methods(load_fights())
    for fid, row in ready.iterrows():
        p = preds.loc[fid]
        has_odds = pd.notna(row["market_p_red"])
        name = "stats_odds" if has_odds else "logistic_regression"
        p_sim, outcomes = simulate_many(row, seed=int(fid[:8], 16))
        out[fid] = {
            "prediction": {"pick": "red" if p[name] >= 0.5 else "blue", "p_red": round(float(p[name]), 3),
                           "model": "stats_odds" if has_odds else "stats_only"},
            "other_models": {"stats_only": round(float(p["logistic_regression"]), 3),
                             "decision_tree": round(float(p["decision_tree"]), 3),
                             "betting_market": round(float(p["betting_market"]), 3) if has_odds else None,
                             "markov_chain": round(p_sim, 3)},
            "markov_outcomes": {k: round(v, 3) for k, v in sorted(outcomes.items())},
            "win_methods": win_methods(row, outcomes, float(p[name]), usual),   # what the site shows
        }
    return out


def main_event_photo(fid, info, earlier):
    """The large photo, looked up once per event."""
    if earlier.get(fid, {}).get("photo_large"):
        return earlier[fid]["photo_large"]
    return ufc.large_photo(info["profile"]) if info and info["profile"] else None


def corner_json(bout, corner, fighters, info):
    fid = bout[f"{corner}_id"]
    bio, stats = fighters[fid]
    info = info or {}
    return {
        "name": bout[corner], "last_name": info.get("last_name"), "fighter_id": fid,
        "country": info.get("country"), "flag": info.get("flag"), "photo": info.get("photo"), "photo_large": None,
        "rank": info.get("rank"), "champion": info.get("champion", False),
        "height_cm": none_if_nan(bio["height_cm"]), "reach_cm": none_if_nan(bio["reach_cm"]), "stance": bio["stance"],
        "dob": None if pd.isna(bio["dob"]) else bio["dob"].strftime("%Y-%m-%d"), **stats,
    }


def none_if_nan(x):
    return None if pd.isna(x) else x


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
        "trained_on": int(joblib.load(MODEL_PATH).scaler.n_samples_seen_),
    })


def main():
    event, bouts, fighters, earlier = scrape()
    update_odds()
    score_live_cards()
    save_numbers()
    if not bouts:
        print("No upcoming card announced.")
        return
    ufc_bouts, api_bouts = ufc.card(event["date"]), api_odds()
    on_ufc = {b["fight_id"]: ufc.match_bout(b["red"], b["blue"], ufc_bouts) for b in bouts}
    for b in bouts:
        if ufc_bouts and not on_ufc[b["fight_id"]]:
            print(f"not found on ufc.com: {b['red']} vs {b['blue']}")
    odds = {b["fight_id"]: bout_odds(b, on_ufc[b["fight_id"]], api_bouts) for b in bouts}
    preds = predict(build_frame(event, bouts, fighters, odds))

    # ufc.com's order (main event first); ufcstats doesn't keep the undercard in order
    order = [(u["red"]["name"], u["blue"]["name"]) for u in ufc_bouts]
    fights = []
    for i, b in enumerate(bouts):
        red, blue, segment = on_ufc[b["fight_id"]] or (None, None, None)
        pair = (red["name"], blue["name"]) if red else None
        place = next((n for n, names in enumerate(order) if pair in (names, names[::-1])), len(order) + i)
        fights.append((place, {
            "fight_id": b["fight_id"], "weight_class": b["weight_class"], "title_bout": b["title_bout"],
            "rounds": b["scheduled_rounds"], "segment": segment,
            "red": corner_json(b, "red", fighters, red), "blue": corner_json(b, "blue", fighters, blue),
            "odds": odds[b["fight_id"]], **preds[b["fight_id"]],
        }))
    fights = [f for _, f in sorted(fights, key=lambda x: x[0])]
    for corner in ("red", "blue"):
        c = fights[0][corner]
        match = on_ufc[fights[0]["fight_id"]]
        c["photo_large"] = main_event_photo(c["fighter_id"], match and match[corner == "blue"], earlier)
    data = {"event_id": event["event_id"], "event": event["event"], "date": f"{event['date']:%Y-%m-%d}",
            "location": event["location"], "fights": fights}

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
    main()
