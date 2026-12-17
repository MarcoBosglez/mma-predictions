"""How each fighter would win: KO/TKO, submission or decision, from the class project's simulator.

The site's own model works this out without the simulator (see mma/site_model.py).

The simulator alone is too sure of itself: a fighter with no UFC knockouts gets a 0% chance of
one, and when it says "88% by KO" it happens about half the time. So its answer is blended with
how fights in that weight class usually end, and counts for more the more wins the fighter has.
On 2023+ fights, results the blend gives a 40% chance happen about 40% of the time.
"""
import numpy as np

METHODS = ("ko", "sub", "dec")
AVERAGE_WINS = 8      # a fighter with 8 UFC wins is half simulator, half average. Chosen on 2010-2022 fights.
OVERALL_FIGHTS = 50   # how much the all-divisions average counts in each weight class


def method_of(method):
    """ufcstats' method -> 'ko', 'sub', 'dec', or None (DQ, overturned...)."""
    method = str(method)
    if method.startswith(("KO", "TKO")):
        return "ko"
    if method == "Submission":
        return "sub"
    return "dec" if method.startswith("Decision") else None


def usual_methods(fights):
    """{weight class: share of wins by KO, submission and decision}, since 2010. None = every division."""
    won = fights[fights["result"].isin(["red", "blue"]) & (fights["date"].dt.year >= 2010)]
    how = won["method"].map(method_of)

    def count(which):
        return np.array([(which == m).sum() for m in METHODS], dtype=float)

    overall = count(how) / count(how).sum()
    usual = {None: overall}
    for weight, group in how.groupby(won["weight_class"]):
        n = count(group)
        usual[weight] = (n + OVERALL_FIGHTS * overall) / (n.sum() + OVERALL_FIGHTS)
    return usual


def win_methods(row, outcomes, p_red, usual):
    """Split each corner's chance of winning by method: {'red': {'ko': 0.21, ...}, 'blue': {...}}.

    The six numbers add up to 1, and each corner's three add up to the model's chance for it.
    """
    average = usual.get(row["weight_class"], usual[None])
    out = {}
    for corner, letter, p_win in (("red", "R_", p_red), ("blue", "B_", 1 - p_red)):
        simulated = np.array([outcomes.get(f"{corner} {m.upper()}", 0) for m in METHODS])
        split = average
        if simulated.sum() > 0:
            trust = row[letter + "wins"] / (row[letter + "wins"] + AVERAGE_WINS)
            split = trust * simulated / simulated.sum() + (1 - trust) * average
        out[corner] = {m: round(float(p_win * share), 4) for m, share in zip(METHODS, split)}
    return out
