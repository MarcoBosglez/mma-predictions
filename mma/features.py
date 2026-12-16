"""Red-minus-blue stat differences used by logistic regression and the decision tree."""

# feature name -> (red column, blue column) in ufc-master.csv
STAT_PAIRS = {
    "age":            ("R_age", "B_age"),
    "reach_cm":       ("R_Reach_cms", "B_Reach_cms"),
    "height_cm":      ("R_Height_cms", "B_Height_cms"),
    "wins":           ("R_wins", "B_wins"),
    "losses":         ("R_losses", "B_losses"),
    "win_streak":     ("R_current_win_streak", "B_current_win_streak"),
    "sig_str_landed": ("R_avg_SIG_STR_landed", "B_avg_SIG_STR_landed"),
    "sig_str_pct":    ("R_avg_SIG_STR_pct", "B_avg_SIG_STR_pct"),
    "td_landed":      ("R_avg_TD_landed", "B_avg_TD_landed"),
    "td_pct":         ("R_avg_TD_pct", "B_avg_TD_pct"),
    "sub_att":        ("R_avg_SUB_ATT", "B_avg_SUB_ATT"),
}

# Stats that aren't in the public repo, if this copy has them. Everything works without them.
try:
    from mma.private.features import EXTRA_PAIRS, add_stats
except ModuleNotFoundError as e:
    if not (e.name or "").startswith("mma.private"):
        raise
    EXTRA_PAIRS, add_stats = {}, None
STAT_PAIRS.update(EXTRA_PAIRS)

FEATURES = [name + "_diff" for name in STAT_PAIRS]
NEEDED_COLUMNS = [c for pair in STAT_PAIRS.values() for c in pair]


def add_diff_features(frame):
    """Drop rows missing any stat (mostly UFC debuts) and add the *_diff columns."""
    data = frame.dropna(subset=NEEDED_COLUMNS).copy()
    for name, (r, b) in STAT_PAIRS.items():
        data[name + "_diff"] = data[r] - data[b]
    return data
