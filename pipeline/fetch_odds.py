"""Fetch moneyline odds for upcoming MMA fights from The Odds API (https://the-odds-api.com).

Needs ODDS_API_KEY in the environment (.env locally, a GitHub secret in the Action).
One call per run. The free plan is 500 credits a month, so a weekly run uses very little.
"""
import os

import numpy as np
import requests

URL = "https://api.the-odds-api.com/v4/sports/mma_mixed_martial_arts/odds"


def american_to_prob(price):
    return -price / (-price + 100) if price < 0 else 100 / (price + 100)


def prob_to_american(p):
    return round(-100 * p / (1 - p)) if p >= 0.5 else round(100 * (1 - p) / p)


def fetch_upcoming_odds(api_key=None, regions="us"):
    """Returns a list of fights: {fighter_a, fighter_b, start_time, p_a, odds_a, odds_b, n_books}.

    p_a is fighter_a's chance of winning, averaged across bookmakers with the cut removed.
    Note: this covers all MMA the bookmakers list, not only the UFC. Match it against the
    ufcstats card to keep only UFC fights.
    """
    api_key = api_key or os.environ["ODDS_API_KEY"]
    resp = requests.get(URL, params={"apiKey": api_key, "regions": regions,
                                     "markets": "h2h", "oddsFormat": "american"}, timeout=30)
    resp.raise_for_status()
    print("Odds API credits left this month:", resp.headers.get("x-requests-remaining"))

    fights = []
    for event in resp.json():
        a, b = event["home_team"], event["away_team"]
        probs = []
        for book in event.get("bookmakers", []):
            for market in book.get("markets", []):
                if market["key"] != "h2h":
                    continue
                prices = {o["name"]: o["price"] for o in market["outcomes"]}
                if a in prices and b in prices:
                    pa, pb = american_to_prob(prices[a]), american_to_prob(prices[b])
                    probs.append(pa / (pa + pb))
        if not probs:
            continue
        p_a = float(np.mean(probs))
        fights.append({"fighter_a": a, "fighter_b": b, "start_time": event["commence_time"],
                       "p_a": p_a, "odds_a": prob_to_american(p_a), "odds_b": prob_to_american(1 - p_a),
                       "n_books": len(probs)})
    return fights


if __name__ == "__main__":
    try:
        from dotenv import load_dotenv
        load_dotenv()
    except ImportError:
        pass
    for f in fetch_upcoming_odds():
        print(f"{f['start_time'][:10]}  {f['fighter_a']} ({f['odds_a']:+d}) vs {f['fighter_b']} ({f['odds_b']:+d})")
