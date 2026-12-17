"""What a past fight's page shows besides its result: both fighters' measurements, UFC numbers and last five
fights before it, and the model's chance of each way to win. Saved in web/data/details.json, one fight per line.

  live cards  copied from what was published before the event (web/data/cards/)
  backtest    worked out again from the fight history, as it was on that day

The numbers are the same ones as on ufcstats.com's fighter pages, which also count a few fights outside the UFC.
The next card has those in predictions.json.
"""
import json
from pathlib import Path

import pandas as pd

from mma.methods import METHODS
from pipeline.last_fights import last_fights, rank_lookup

DETAILS_PATH = Path(__file__).resolve().parents[1] / "web" / "data" / "details.json"
FIRST_YEAR = 2026     # the first year with a page per fight: PAST_CARDS_FROM in web/src/lib/data/index.ts
STATS = ("sig_str_landed_per_min", "sig_str_accuracy_pct", "sig_str_absorbed_per_min", "sig_str_defense_pct",
         "td_per_15_min", "td_accuracy_pct", "td_defense_pct", "sub_att_per_15_min")
CORNER = ("record", "ufc_record", "dob", "height_cm", "reach_cm", "stance", *STATS, "last_fights")


def none_if_nan(x):
    return None if pd.isna(x) else x


def ufc_numbers(fights, fighter_id, date):
    """{'ufc_record': '10-5', and STATS} from their UFC fights before `date`. The stats are None on a debut."""
    earlier = fights[(fights["date"] < date) & ((fights["red_id"] == fighter_id) | (fights["blue_id"] == fighter_id))]
    is_red = earlier["red_id"] == fighter_id
    won = ((earlier["result"] == "red") & is_red) | ((earlier["result"] == "blue") & ~is_red)
    lost = earlier["result"].isin(["red", "blue"]) & ~won
    draws = (earlier["result"] == "draw").sum()
    out = {"ufc_record": f"{won.sum()}-{lost.sum()}" + (f"-{draws}" if draws else ""), **dict.fromkeys(STATS)}

    counted = earlier[earlier["r_sig_att"].notna()]
    minutes = counted["minutes"].sum()
    if not minutes:
        return out
    red = counted["red_id"] == fighter_id
    did = {t: counted[f"r_{t}"].where(red, counted[f"b_{t}"]).sum() for t in ("sig_landed", "sig_att", "td_landed", "td_att", "sub_att")}
    took = {t: counted[f"b_{t}"].where(red, counted[f"r_{t}"]).sum() for t in ("sig_landed", "sig_att", "td_landed", "td_att")}

    def pct(part, whole):             # ufcstats cuts the decimals instead of rounding
        return int(100 * part / whole) if whole else None

    def kept_out(landed, tried):      # the share of the opponent's attempts that missed
        return pct(tried - landed, tried)

    return {
        **out,
        "sig_str_landed_per_min": round(float(did["sig_landed"] / minutes), 2),
        "sig_str_accuracy_pct": pct(did["sig_landed"], did["sig_att"]),
        "sig_str_absorbed_per_min": round(float(took["sig_landed"] / minutes), 2),
        "sig_str_defense_pct": kept_out(took["sig_landed"], took["sig_att"]),
        "td_per_15_min": round(float(15 * did["td_landed"] / minutes), 2),
        "td_accuracy_pct": pct(did["td_landed"], did["td_att"]),
        "td_defense_pct": kept_out(took["td_landed"], took["td_att"]),
        "sub_att_per_15_min": round(float(15 * did["sub_att"] / minutes), 1),
    }


def win_methods(p):
    """{'red': {'ko', 'sub', 'dec'}, 'blue': ...} from a row of the model's predictions."""
    return {c: {m: round(float(p[f"{c}_{m}"]), 4) for m in METHODS} for c in ("red", "blue")}


def backtest_details(fights, fighters, predictions):
    """{fight_id: details} for every fight since FIRST_YEAR. `predictions` is indexed by fight id."""
    bios = fighters.set_index("fighter_id")
    out = {}
    for f in fights[fights["date"].dt.year >= FIRST_YEAR].itertuples(index=False):
        corners = {}
        for corner, fid in (("red", f.red_id), ("blue", f.blue_id)):
            bio = bios.loc[fid]
            corners[corner] = {
                "record": None,       # ufcstats only has today's
                "dob": None if pd.isna(bio["dob"]) else f"{bio['dob']:%Y-%m-%d}", "height_cm": none_if_nan(bio["height_cm"]),
                "reach_cm": none_if_nan(bio["reach_cm"]), "stance": none_if_nan(bio["stance"]), **ufc_numbers(fights, fid, f.date),
            }
        out[f.fight_id] = {"rounds": int(f.scheduled_rounds) if pd.notna(f.scheduled_rounds) else None,
                           "win_methods": win_methods(predictions.loc[f.fight_id]) if f.fight_id in predictions.index else None, **corners}
    return out


def live_details(card_fight, red_id):
    """The same from a published card. red_id: the red corner in the result, ufcstats can switch them afterwards."""
    same = card_fight["red"]["fighter_id"] == red_id
    sides = {"red": "red" if same else "blue", "blue": "blue" if same else "red"}
    methods = card_fight.get("win_methods")
    return {"rounds": card_fight["rounds"],
            "win_methods": methods and {c: methods[was] for c, was in sides.items()},
            **{c: {k: card_fight[was].get(k) for k in CORNER} for c, was in sides.items()}}


def add_last_fights(details, fights, fighters):
    """Fill in both fighters' last five for the fights that don't have them, like cards published before they existed."""
    ranks, bios = rank_lookup(fights), fighters.set_index("fighter_id", drop=False)
    for f in fights[fights["fight_id"].isin(details)].itertuples(index=False):
        for corner, fid in (("red", f.red_id), ("blue", f.blue_id)):
            if details[f.fight_id][corner].get("last_fights") is None:
                details[f.fight_id][corner]["last_fights"] = last_fights(fights, ranks, bios.loc[fid], f.date)
    return details


def load_details():
    return json.loads(DETAILS_PATH.read_text(encoding="utf-8")) if DETAILS_PATH.exists() else {}


def save_details(details):
    lines = ",\n".join(f"{json.dumps(i)}: {json.dumps(d, ensure_ascii=False, allow_nan=False)}" for i, d in sorted(details.items()))
    DETAILS_PATH.write_text("{\n" + lines + "\n}\n", encoding="utf-8", newline="\n")
