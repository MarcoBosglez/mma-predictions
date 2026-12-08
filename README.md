# How Predictable Is MMA?

Comparing machine learning models to betting odds in UFC fight prediction.

This started as my graduate mini-project for CS-545 Data Science at DigiPen Institute of Technology (Fall 2026), presented in a 20–25 minute talk. The next step is a website that predicts every upcoming UFC card automatically.

## Results (1,412 test fights, 2023–2026)

The models learned from 2010–2022 fights and were tested on 2023–2026 fights they had never seen.

| Predictor | Accuracy |
|---|---|
| **Stats + odds** (logistic regression with the betting odds as a feature) | **71.0%** |
| Betting favorite | 69.4% |
| Logistic regression, stats only | 65.2% |
| Markov chain simulator | 64.2% |
| Decision tree | 63.1% |
| Always pick the red corner | 55.7% |

The best prediction uses both the fighters' stats and the betting odds. Most of that 71% comes from the odds themselves, and even the favorite loses about 3 fights out of 10.

## What's in the repo

```
notebooks/      the original CS-545 notebook
presentation/   the final slides
mma/            notebook code as modules
  data.py         load fights, odds -> probabilities
  features.py     red-minus-blue stat differences
  models.py       logistic regression, decision tree, stats + odds
  markov.py       Markov chain fight simulator
pipeline/
  train.py              train and save the models (--evaluate reproduces the table above)
  fetch_odds.py         odds for upcoming fights from The Odds API
  scrape_ufcstats.py    next UFC card + fighter stats from ufcstats.com (stub, to do)
  predict_upcoming.py   weekly job -> web/public/predictions.json
models/         saved models (small, committed so the weekly job doesn't retrain)
web/            Next.js site (to do, see web/README.md)
.github/workflows/weekly-predictions.yml   runs the weekly job and commits the predictions
```

## Run it

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

python -m pipeline.train --evaluate   # reproduces the results table
python -m pipeline.train              # trains on every fight, saves models/fight_models.joblib
```

## Keys

The only key is for the odds API. It never goes in the code or in git.

1. Get a free key at [the-odds-api.com](https://the-odds-api.com).
2. **Locally:** copy `.env.example` to `.env` and paste the key. `.env` is in `.gitignore`.
3. **GitHub:** repo → Settings → Secrets and variables → Actions → New repository secret, named `ODDS_API_KEY`.
4. Vercel doesn't need any key. The site only reads the JSON file the Action commits.

## How the weekly update works

```
GitHub Action (every Monday, or the "Run workflow" button)
  → scrape the next UFC card + fighter stats (ufcstats.com)
  → fetch the odds (The Odds API)
  → run stats + odds, the other models and the Markov simulator
  → write web/public/predictions.json and commit it
  → Vercel sees the commit and redeploys the site
```

Nobody has to add fights by hand or push anything.

## Roadmap

### Data
- [ ] **Scrape ufcstats.com:** upcoming events, each event's bouts, and each fighter's page (fill in `pipeline/scrape_ufcstats.py`).
- [ ] **Add new fights every week:** after each event, scrape the results and add them to the history, so fighter stats and the training data keep growing.
- [ ] **Fill the gap:** the Ultimate UFC Dataset stops at March 28, 2026. Look for a more recent dataset, or scrape April 2026 onward.
- [ ] **Maybe build the dataset from scratch** from ufcstats.com, so training and weekly predictions come from the same source and the same definitions.
- [ ] **Match fighter names** between ufcstats and the odds API (accents, "Jr.", nicknames).
- [ ] **Feature mismatch:** ufcstats career stats (SLpM, Str. Acc., TD Avg., ...) aren't defined exactly like the dataset's averages. Compute training features the same way the scraper does, then retrain.

### Automation
- [ ] **Odds from a JSON API:** `pipeline/fetch_odds.py` (The Odds API, 1 call per run).
- [ ] **Save the key** as the `ODDS_API_KEY` GitHub secret.
- [ ] **Run weekly:** once the scraper works, uncomment the `schedule` lines in `.github/workflows/weekly-predictions.yml`. Until then, test it with the "Run workflow" button and check the first few runs by hand.
- [ ] **Retrain** every few months as new fights are added.

- [ ] **Start from an existing scraper:** [neelagiriaditya/ufc-scraper](https://github.com/neelagiriaditya/ufc-scraper) (MIT, Aug 2026). Scrapes every fighter, event, fight and round into SQLite and exports a `master.csv`. Completed fights only, so the upcoming card needs its own small scraper (or comes from the odds API).
- [ ] **ufcstats.com has a bot-check:** that scraper needs a real, visible Chrome window, so scraping probably won't work on GitHub's servers. Run it on my own PC weekly (Windows Task Scheduler or a self-hosted GitHub runner) and push the new `predictions.json`.
- [ ] **Build training features from the scraped fights:** for each fight, average each fighter's earlier fights only, so nothing from the future leaks in.

### Website
- [ ] Create the Next.js app in `web/` and deploy it on Vercel (Root Directory: `web`).
- [ ] **Home:** the next card with the stats + odds pick for every fight.
- [ ] **Fight page:** the other models and the Markov chain's breakdown of how the fight ends.
- [ ] **About page:** the results table, the paper and the data credits.
- [ ] **Disclaimer** on every page.

### Model ideas (from the presentation)
- [ ] **Zero chances:** give fighters with no UFC knockouts a small chance instead of zero.
- [ ] **Fight history:** opponent quality, earlier fights between the same two fighters, time off.
- [ ] **Defense:** how hard the opponent is to hit or take down.
- [ ] **Fight-night weight:** fighters weigh about the same at weigh-ins but rehydrate differently.

### Later
- [ ] **Matchup simulator:** pick any two fighters and run the Markov chain for a "what if" fight. Not for now.

## Disclaimer

For entertainment and educational purposes only. **This is not betting advice.** The predictions were about 71% accurate on past fights, and accuracy doesn't mean a bet would make money: the bookmakers' cut is built into the odds, and this model was never tested for profit.

## Credits

- **Paper:** Holmes, B., McHale, I. G. and Żychaluk, K. (2023). A Markov chain model for forecasting results of mixed martial arts contests. *International Journal of Forecasting*, 39(2), 623–640. https://doi.org/10.1016/j.ijforecast.2022.01.007
- **Data:** [Ultimate UFC Dataset](https://www.kaggle.com/datasets/mdabbert/ultimate-ufc-dataset) by mdabbert, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Used to train the models. Not redistributed in this repo, it's downloaded with kagglehub.
- **Live data:** fighter stats from [ufcstats.com](http://ufcstats.com), odds from [The Odds API](https://the-odds-api.com).
- **Course:** CS-545 Data Science, DigiPen Institute of Technology, Prof. Barnabas Bede.

## License

- [ ] Pick a license for the code (MIT is the usual choice) and add a `LICENSE` file.
