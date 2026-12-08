"""Markov chain fight simulator (simplified version of Holmes, McHale & Zychaluk, 2023).

States: standing, red on top, blue on top. Absorbing states: KO, SUB, DEC.
One step = one minute. No training: the rates come straight from each fighter's stats.
"""
import random
from collections import Counter

STAND_UP = 0.3   # chance per minute that a fight on the ground goes back to standing


def fighter_rates(row, corner):
    """corner is 'R_' or 'B_'. Uses the ufc-master.csv column names."""
    minutes_fought = max(row[corner + "total_rounds_fought"] * 5, 5)
    return {
        "ko":     min(row[corner + "win_by_KO/TKO"] / minutes_fought, 0.2),         # KO chance per standing minute
        "sub":    min(row[corner + "win_by_Submission"] / minutes_fought * 3, 0.3),  # sub chance per minute on top
        "td":     min(row[corner + "avg_TD_landed"] / 15, 0.5),                      # takedown chance per standing minute
        "strike": row[corner + "avg_SIG_STR_landed"] + 1,                           # striking volume, for decisions
    }


def simulate_fight(red, blue, minutes, rng=random):
    state = "standing"
    points = {"red": 0.0, "blue": 0.0}
    red_share = red["strike"] / (red["strike"] + blue["strike"])

    for _ in range(minutes):
        if state == "standing":
            if rng.random() < red["ko"]:  return "red", "KO"
            if rng.random() < blue["ko"]: return "blue", "KO"
            if rng.random() < red["td"]:    state = "red on top"
            elif rng.random() < blue["td"]: state = "blue on top"
            else:
                points["red"] += red_share
                points["blue"] += 1 - red_share
        else:
            top = "red" if state == "red on top" else "blue"
            top_fighter = red if top == "red" else blue
            if rng.random() < top_fighter["sub"]: return top, "SUB"
            if rng.random() < STAND_UP:
                state = "standing"
            else:
                points[top] += 1

    if points["red"] == points["blue"]:
        return rng.choice(["red", "blue"]), "DEC"
    return ("red" if points["red"] > points["blue"] else "blue"), "DEC"


def simulate_many(row, n_sims=1000, seed=None):
    """Returns P(red wins) and the share of each outcome, e.g. {'red KO': 0.12, ...}."""
    rng = random.Random(seed)
    red, blue = fighter_rates(row, "R_"), fighter_rates(row, "B_")
    minutes = int(row["no_of_rounds"]) * 5
    sims = [simulate_fight(red, blue, minutes, rng) for _ in range(n_sims)]
    outcomes = Counter(f"{w} {m}" for w, m in sims)
    p_red = sum(w == "red" for w, _ in sims) / n_sims
    return p_red, {k: v / n_sims for k, v in outcomes.items()}
