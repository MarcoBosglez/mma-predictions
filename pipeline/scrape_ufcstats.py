"""Scrape ufcstats.com: the next UFC card and each fighter's stats going into it.

STATUS: stub. The functions below define what the rest of the pipeline expects.
Fill in the parsing (requests + BeautifulSoup). Be polite: cache pages and sleep between requests.

Pages to start from:
    http://ufcstats.com/statistics/events/upcoming    upcoming events
    http://ufcstats.com/statistics/events/completed   past events (for keeping history up to date)
    event page                                         list of bouts, weight class, title fight
    fighter page                                       record, height, reach, DOB, stance, career stats
"""
import time

import requests

HEADERS = {"User-Agent": "mma-predictions (personal project)"}
DELAY_SECONDS = 1.0


def get(url):
    time.sleep(DELAY_SECONDS)
    resp = requests.get(url, headers=HEADERS, timeout=30)
    resp.raise_for_status()
    return resp.text


def next_event():
    """Return {'name', 'date', 'url'} for the next upcoming UFC event."""
    raise NotImplementedError("parse the upcoming events page")


def event_bouts(event_url):
    """Return a list of bouts: {'red', 'blue', 'red_url', 'blue_url', 'weight_class', 'rounds'}.

    rounds: 5 for main events and title fights, otherwise 3.
    """
    raise NotImplementedError("parse the event page")


def fighter_stats(fighter_url):
    """Return the fighter's stats going into the fight.

    Must produce the same values the models were trained on (see mma/features.py and
    mma/markov.py): age, reach, height, wins, losses, current win streak, average significant
    strikes landed and %, average takedowns landed and %, average submission attempts,
    KO/TKO wins, submission wins and total rounds fought.

    ufcstats career stats (SLpM, Str. Acc., TD Avg., ...) are not defined exactly like the
    dataset's averages. See "Feature mismatch" in the README before retraining.
    """
    raise NotImplementedError("parse the fighter page")


def completed_results(since_date):
    """Return results of every fight since since_date, to add new rows to the history each week."""
    raise NotImplementedError("parse completed events")
