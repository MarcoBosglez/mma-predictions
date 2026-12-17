"""Read the next card's page on ufc.com: photos, countries, rankings, card order and odds.

One event page covers the whole card, so a run opens two pages, plus the two main event
fighters' pages the first time. Photos and flags are only linked, never downloaded.
ufc.com's robots.txt asks for 15 seconds between requests.
"""
import re
import time
from datetime import datetime, timedelta, timezone
from difflib import SequenceMatcher
from urllib.parse import urlsplit

import pycountry
import requests
from bs4 import BeautifulSoup

from mma.data import name_key
from mma.history import clean

BASE = "https://www.ufc.com"
DELAY_SECONDS = 15
STARTS = ("data-early-card-timestamp", "data-prelims-card-timestamp", "data-main-card-timestamp")
SEGMENTS = {"main-card": "main", "prelims-card": "prelims", "early-prelims": "early-prelims"}

_last_request = 0.0


def get(url):
    global _last_request
    time.sleep(max(0, _last_request + DELAY_SECONDS - time.monotonic()))
    try:
        resp = requests.get(url, timeout=60)
    finally:
        _last_request = time.monotonic()
    resp.raise_for_status()
    return resp


def event_path(html, date):
    """(the /event/... link, when its first fight starts) for the card on `date`, or (None, None).

    It's found by the main card's start time, which is in UTC, so allow a day.
    """
    soup = BeautifulSoup(html, "lxml")
    for card in soup.select(".c-card-event--result"):
        stamp, link = card.select_one("[data-main-card-timestamp]"), card.select_one('a[href*="/event/"]')
        if not stamp or not link or not stamp["data-main-card-timestamp"]:
            continue
        start = datetime.fromtimestamp(int(stamp["data-main-card-timestamp"]), timezone.utc).replace(tzinfo=None)
        if timedelta(0) <= start - date < timedelta(days=1, hours=12):
            first = min(int(stamp[k]) for k in STARTS if stamp.get(k))
            return urlsplit(link["href"]).path, datetime.fromtimestamp(first, timezone.utc)
    return None, None


def country_code(flag_code):
    """ufc.com's two-letter flag code -> the three-letter code shown on the site."""
    if flag_code.upper() == "EN":   # not an ISO code: ufc.com gives England its own flag
        return "ENG"
    country = pycountry.countries.get(alpha_2=flag_code.upper())
    return country.alpha_3 if country else flag_code.upper()


def _american(text):
    m = re.fullmatch(r"[+-]?\d{3,}", clean(text).replace("−", "-"))
    return int(m[0]) if m else None


def parse_card(html):
    """Bouts in card order: {'segment', 'red': {...}, 'blue': {...}}."""
    soup = BeautifulSoup(html, "lxml")
    bouts, seen = [], set()
    for section, segment in SEGMENTS.items():
        for item in soup.select(f"#{section} .c-listing-fight"):
            if item.get("data-fmid") in seen:
                continue
            seen.add(item.get("data-fmid"))
            odds = [_american(o.text) for o in item.select(".c-listing-fight__odds-amount")]
            ranks = [clean(r.text) for r in item.select(".c-listing-fight__ranks-row .c-listing-fight__corner-rank")]
            bout = {"segment": segment}
            for i, corner in enumerate(("red", "blue")):
                name = item.select_one(f".c-listing-fight__corner-name--{corner}")
                flag = item.select_one(f".c-listing-fight__country--{corner} img")
                photo = item.select_one(f".c-listing-fight__corner-image--{corner} img")
                family = name.select_one(".c-listing-fight__corner-family-name")
                link = name.select_one("a")
                country = re.search(r"/flags/([A-Z]{2})\.", flag["src"], re.I) if flag else None
                rank = re.search(r"#(\d+)", ranks[i]) if len(ranks) == 2 else None
                src = photo["src"] if photo else ""
                bout[corner] = {
                    "name": clean(name.text),
                    "last_name": clean(family.text) if family else None,
                    "profile": urlsplit(link["href"]).path if link else None,
                    "country": country_code(country[1]) if country else None,
                    "flag": flag["src"] if country else None,
                    "rank": int(rank[1]) if rank else None,
                    "champion": len(ranks) == 2 and ranks[i].upper() in ("C", "IC"),
                    "odds": odds[i] if len(odds) == 2 else None,
                    "photo": src if "/s3/" in src else None,             # anything else is a placeholder
                }
            bouts.append(bout)
    return bouts


def card(date):
    """(the bouts on ufc.com's card on `date`, when the first one starts), or ([], None) if it doesn't list one."""
    path, starts = event_path(get(BASE + "/events").text, date)
    if path is None:
        print(f"ufc.com has no event on {date:%Y-%m-%d}; photos, countries and rankings will be empty")
        return [], None
    return parse_card(get(BASE + path).text), starts


def match_bout(red, blue, bouts):
    """Find a ufcstats bout on the ufc.com card. Returns (ufc.com red, ufc.com blue, segment) or None.

    Both names are compared at once, so one spelling difference doesn't lose the fight.
    """
    def score(a, b):
        return SequenceMatcher(None, name_key(a), name_key(b)).ratio()

    best = (0, None)
    for b in bouts:
        for mine, theirs in ((b["red"], b["blue"]), (b["blue"], b["red"])):
            total = (score(red, mine["name"]) + score(blue, theirs["name"])) / 2
            best = max(best, (total, (mine, theirs, b["segment"])), key=lambda x: x[0])
    return best[1] if best[0] >= 0.75 else None


def event_paths(name, date):
    """Addresses a past event could have on ufc.com."""
    numbered = re.match(r"UFC (\d+)", name)
    if numbered:
        return [f"/event/ufc-{numbered[1]}"]
    by_date = f"/event/ufc-fight-night-{date:%B-%d-%Y}".lower()
    by_name = "/event/" + re.sub(r"[^a-z0-9]+", "-", name.split(":")[0].lower()).strip("-")
    return [by_date, by_name] if "Fight Night" in name else [by_name, by_date]


def past_card(name, date, fights):
    """The ufc.com side of a finished event: {fight_id: (ufc.com red, ufc.com blue)}."""
    for path in event_paths(name, date):
        try:
            bouts = parse_card(get(BASE + path).text)
        except requests.HTTPError:
            continue
        matches = {f.fight_id: match_bout(f.red, f.blue, bouts) for f in fights.itertuples()}
        found = {i: m[:2] for i, m in matches.items() if m}
        if found:
            return found
    return {}


def large_photo(profile_path):
    """The bigger picture on a fighter's own page, for the main event. None if there isn't one."""
    try:
        image = BeautifulSoup(get(BASE + profile_path).text, "lxml").select_one("img.hero-profile__image")
    except requests.RequestException as e:
        print(f"large photo skipped ({e})")
        return None
    return image["src"] if image and "/s3/" in image.get("src", "") else None
