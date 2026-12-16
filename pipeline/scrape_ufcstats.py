"""Scrape ufcstats.com: upcoming cards, finished fights and fighter pages.

The site runs a short JavaScript browser check, so this opens a normal, visible browser
window (Edge or Chrome) and reads the pages one at a time, with a pause between them.
Run it on a PC: it won't work on a server without a screen.
"""
import re
import time
from datetime import datetime

import pandas as pd
from bs4 import BeautifulSoup

from mma.history import TOTALS, clean, fight_minutes, landed_of, to_cm, weight_class_of

BASE = "https://www.ufcstats.com"
DELAY_SECONDS = 3
RETRY_WAITS = (0, 30, 120)   # the site sometimes stops answering for a minute


class Browser:
    """with Browser() as site: site.get('/statistics/events/upcoming', '.b-statistics__table-events')"""

    def __enter__(self):
        from playwright.sync_api import Error, sync_playwright
        self._pw = sync_playwright().start()
        self._browser = None
        for channel in ("msedge", "chrome"):
            try:
                self._browser = self._pw.chromium.launch(channel=channel, headless=False)
                break
            except Error as e:
                error = e
        if self._browser is None:
            self._pw.stop()
            raise RuntimeError("Needs Microsoft Edge or Google Chrome installed") from error
        self._page = self._browser.new_page()
        return self

    def __exit__(self, *_):
        self._browser.close()
        self._pw.stop()

    def get(self, path, ready):
        """Open a page, wait until `ready` (a CSS selector) is in it, return the parsed HTML."""
        from playwright.sync_api import Error
        for wait in RETRY_WAITS:
            time.sleep(DELAY_SECONDS + wait)
            try:
                self._page.goto(BASE + path, timeout=60_000)
                # the browser check reloads the page, so also wait for the whole document:
                # reading it as soon as `ready` appears can cut the last rows off
                self._page.wait_for_function(
                    "ready => document.readyState === 'complete' && document.querySelector(ready)",
                    arg=ready, timeout=45_000)
                return BeautifulSoup(self._page.content(), "lxml")
            except Error as e:
                error = e
        raise RuntimeError(f"Could not load {path}") from error


def id_of(href):
    return href.rstrip("/").rsplit("/", 1)[-1]


def _date(text):
    return datetime.strptime(clean(text), "%B %d, %Y")


# ---------- events ----------

def parse_events(soup):
    events = []
    for row in soup.select(".b-statistics__table-events tr"):
        link, date = row.select_one("a"), row.select_one(".b-statistics__date")
        if link and date:
            events.append({"event_id": id_of(link["href"]), "event": clean(link.text), "date": _date(date.text),
                           "location": clean(row.select("td")[1].text)})
    return events


def upcoming_events(site):
    """Announced events, soonest first."""
    events = parse_events(site.get("/statistics/events/upcoming", ".b-statistics__table-events"))
    return sorted(events, key=lambda e: e["date"])


def completed_events(site):
    """Every past event. The site also lists the next event here, so drop anything not over yet."""
    events = parse_events(site.get("/statistics/events/completed?page=all", ".b-statistics__table-events"))
    today = datetime.now().replace(hour=0, minute=0, second=0, microsecond=0)
    return [e for e in events if e["date"] < today]


def parse_event_rows(soup):
    """Bouts on an event page, main event first. `done` is False until the fight has a result."""
    rows = []
    for i, tr in enumerate(soup.select("tr.row-clickable")):
        cells = tr.select("td")
        (red, blue) = cells[1].select("a")[:2]
        title = bool(tr.select_one('img[alt="Title fight"], img[src*="belt"]'))
        rows.append({
            "fight_id": id_of(tr["data-href"]),
            "red_id": id_of(red["href"]), "red": clean(red.text),
            "blue_id": id_of(blue["href"]), "blue": clean(blue.text),
            "weight_class": weight_class_of(cells[6].text), "title_bout": title,
            "scheduled_rounds": 5 if title or i == 0 else 3,
            "done": bool(cells[0].select_one(".b-flag")),
        })
    return rows


def event_bouts(site, event_id):
    return parse_event_rows(site.get(f"/event-details/{event_id}", ".b-fight-details__table-body"))


# ---------- one finished fight ----------

def parse_fight(soup, fight_id, event):
    """One fights.csv row. Red is the first fighter on the page."""
    people = soup.select(".b-fight-details__person")
    links = [p.select_one(".b-fight-details__person-name a") for p in people]
    status = [clean(p.select_one(".b-fight-details__person-status").text) for p in people]
    result = {("W", "L"): "red", ("L", "W"): "blue", ("D", "D"): "draw", ("NC", "NC"): "nc"}[tuple(status)]

    info = {}
    for label in soup.select(".b-fight-details__label"):
        name = clean(label.text).rstrip(":")
        info[name] = clean(clean(label.parent.text).removeprefix(clean(label.text)))
    title = clean(soup.select_one(".b-fight-details__fight-title").text)

    row = {
        "fight_id": fight_id, "event_id": event["event_id"], "event": event["event"], "date": event["date"],
        "red_id": id_of(links[0]["href"]), "red": clean(links[0].text),
        "blue_id": id_of(links[1]["href"]), "blue": clean(links[1].text),
        "result": result, "weight_class": weight_class_of(title), "title_bout": "Title" in title,
        "scheduled_rounds": int(re.match(r"\d+", info["Time format"])[0]) if info["Time format"][:1].isdigit() else None,
        "method": info["Method"], "round": int(info["Round"]), "time": info["Time"],
        "minutes": fight_minutes(info["Round"], info["Time"], info["Time format"]),
    }
    row.update({f"{c}_{t}": None for c in "rb" for t in TOTALS})
    totals = soup.select_one(".b-fight-details__table-body tr")   # first table: whole-fight totals
    if totals:
        cells = [[clean(p.text) for p in td.select("p")] for td in totals.select("td")]
        for i, c in enumerate("rb"):
            row[f"{c}_kd"], row[f"{c}_sub_att"] = int(cells[1][i]), int(cells[7][i])
            row[f"{c}_sig_landed"], row[f"{c}_sig_att"] = landed_of(cells[2][i])
            row[f"{c}_td_landed"], row[f"{c}_td_att"] = landed_of(cells[5][i])
    return row


def fight(site, fight_id, event):
    return parse_fight(site.get(f"/fight-details/{fight_id}", ".b-fight-details__persons"), fight_id, event)


# ---------- fighters ----------

def parse_fighter(soup, fighter_id):
    """(fighters.csv row, career stats shown on the page, ids of every fight listed)"""
    info = {}
    for li in soup.select(".b-list__box-list-item"):
        label = clean(li.select_one("i").text)
        info[label.rstrip(":.").lower()] = clean(clean(li.text).removeprefix(label))

    def number(key):
        m = re.match(r"[\d.]+", info.get(key, ""))
        return float(m[0]) if m else None

    try:
        dob = datetime.strptime(info["dob"], "%b %d, %Y")
    except ValueError:   # '--'
        dob = pd.NaT
    bio = {"fighter_id": fighter_id, "fighter": clean(soup.select_one(".b-content__title-highlight").text),
           "height_cm": to_cm(info["height"]), "reach_cm": to_cm(info["reach"]),
           "weight_lbs": number("weight"), "stance": info["stance"] or None, "dob": dob}
    stats = {
        "record": clean(soup.select_one(".b-content__title-record").text).removeprefix("Record: "),
        "sig_str_landed_per_min": number("slpm"), "sig_str_accuracy_pct": number("str. acc"),
        "sig_str_absorbed_per_min": number("sapm"), "sig_str_defense_pct": number("str. def"),
        "td_per_15_min": number("td avg"), "td_accuracy_pct": number("td acc"),
        "td_defense_pct": number("td def"), "sub_att_per_15_min": number("sub. avg"),
    }
    fights = [id_of(tr["data-href"]) for tr in soup.select("tr.row-clickable[data-href]")]
    return bio, stats, fights


def fighter(site, fighter_id):
    return parse_fighter(site.get(f"/fighter-details/{fighter_id}", ".b-list__info-box"), fighter_id)
