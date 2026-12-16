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

### Update: the same test with clean stats (1,444 fights)

The table above is the class project, on the Kaggle dataset. Building the website turned up two problems in that dataset's "pre-fight" averages: strikes switch from per fight to per minute during 2019, and from 2019–2020 on many averages were collected after the fight. From 2022 on, nearly every fighter making a UFC debut already has career averages.

The website's models use stats rebuilt from every earlier UFC fight, so nothing from the future gets in. Odds come from the Kaggle dataset up to March 2026 and from ufc.com after that. Same split (train 2010–2022, test 2023–December 2026), without fights where someone has no earlier UFC fight. The favorite's number counts the few even-odds fights as red picks.

| Predictor | Accuracy |
|---|---|
| **Stats + odds** | **69.8%** |
| Betting favorite | 69.7% |
| Logistic regression, stats only | 63.6% |
| Decision tree | 60.9% |
| Markov chain simulator | 59.0% |
| Always pick the red corner | 55.3% |

The conclusion holds: stats + odds and the favorite are tied. The stats-only models and the simulator are a bit weaker than they first looked.

## What's in the repo

```
notebooks/      the original CS-545 notebook
presentation/   the final slides
mma/            notebook code as modules
  data.py         load fights, odds -> probabilities
  features.py     red-minus-blue stat differences
  models.py       logistic regression, decision tree, stats + odds
  markov.py       Markov chain fight simulator
  methods.py      each fighter's chance of winning by KO, submission or decision
  history.py      each fighter's stats before a fight, from earlier fights only
  private/        extra stats I keep to myself (not in git, the code runs without them)
pipeline/
  build_history.py      run once: every UFC fight since 1993 -> data/history/
  update_history.py     adds new events, skips what's already saved
  train.py              train and save the models (--evaluate prints the accuracy table)
  scrape_ufcstats.py    cards, results and fighter pages from ufcstats.com
  scrape_ufc.py         photos, countries, rankings and odds from ufc.com
  fetch_odds.py         odds for upcoming fights from The Odds API (optional)
  odds_history.py       odds for past fights that aren't in the Kaggle dataset
  photos.py             photo and flag links for the fighters on past cards
  results.py            past cards for the site: the backtest, and scoring live predictions
  predict_upcoming.py   weekly job -> web/data/
  publish.py            commits web/data/ and pushes it
  weekly.cmd            what Windows Task Scheduler runs every Monday
data/history/   the fight history (not in git, build_history re-creates it)
models/         the trained model (not in git, pipeline.train re-creates it)
web/            Next.js site (see web/README.md)
  data/           what the site shows: next card, past results. Written by the weekly job
.github/workflows/weekly-predictions.yml   off: ufcstats.com needs a real browser window
```

## Run it

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt

python -m pipeline.build_history      # once, about 8 minutes
python -m pipeline.odds_history       # once, about 10 minutes
python -m pipeline.train --evaluate   # the clean-stats table (add --kaggle-stats for the class project's)
python -m pipeline.train              # trains on every fight, saves models/fight_models.joblib
python -m pipeline.results --backtest # past cards for the site
python -m pipeline.photos             # once, about 11 minutes: photo links for the past cards
python -m pipeline.predict_upcoming   # the weekly job: new results + next card
python -m pipeline.publish            # commit web/data/ and push it
```

## Keys

The only key is for the odds API, and it's optional: without it, the job uses the odds shown on ufc.com. It never goes in the code or in git.

1. Get a free key at [the-odds-api.com](https://the-odds-api.com).
2. **Locally:** copy `.env.example` to `.env` and paste the key. `.env` is in `.gitignore`.
3. **GitHub:** repo → Settings → Secrets and variables → Actions → New repository secret, named `ODDS_API_KEY`.
4. Vercel doesn't need any key. The site only reads the JSON file the Action commits.

## How the weekly update works

```mermaid
flowchart LR
  subgraph web["Websites it reads"]
    stats["<b>ufcstats.com</b><br>results, next card,<br>fighter stats"]
    ufc["<b>ufc.com</b><br>odds, rankings, links<br>to photos and flags"]
  end

  subgraph pc["My PC, every Monday at 9am"]
    add["1. Add new results"]
    history[("Fight history<br>9,000+ fights")]
    score["2. Score the last card"]
    read["3. Read the next card"]
    predict["4. Predict every fight"]
    files["5. Write web/data/"]
  end

  subgraph online["Online"]
    github["GitHub"]
    vercel["Vercel"]
    visitor(["Visitor<br>English or Spanish"])
  end

  subgraph retrain["Only when I retrain"]
    kaggle["<b>Kaggle dataset</b><br>past odds"]
    train["Train the model"]
  end

  stats -->|past events| add --> history
  history -->|who won| score --> files
  stats -->|next card| read
  ufc --> read --> predict
  history -->|earlier fights only| predict --> files
  files -->|6. auto-push| github -->|rebuild| vercel --> visitor
  kaggle --> train
  history --> train -->|trained model| predict

  classDef source fill:#cfe3fb,stroke:#1c5fb5,color:#121a2c
  classDef saved fill:#d6efd8,stroke:#2f7d3b,color:#121a2c
  classDef model fill:#ffd2ad,stroke:#c2560a,color:#121a2c
  class stats,ufc,kaggle source
  class history,files saved
  class predict,train model
```

Blue is a website or dataset it reads, green is saved data, orange is the model. Everything in "My PC" is one script, `pipeline/weekly.cmd`.

- **Only new data is read.** Fights, events and odds already saved are never opened again. Fighters on the next card are read once per card, so if the card is the same as last week only the event lists and odds are checked.
- **No duplicates:** everything is saved by its ufcstats id. If nothing changed, no file is touched and nothing is pushed.
- **It needs a PC:** ufcstats.com checks for a real browser, so an Edge or Chrome window opens for a few minutes. Closing it stops that run; the next one catches up.
- **Odds arrive late:** fights without odds yet are predicted from stats only (`"model": "stats_only"`) until a later run finds them.
- **Debuts:** a fighter with no earlier UFC fight has no stats, so that fight has no prediction. `no_prediction` says why.
- **Log:** `data/weekly.log`. To run it now: `schtasks /Run /TN "MMA Preds weekly"`.
- **Publishing:** only `web/data/` is committed; your other changes are left alone. It doesn't push if you're on another branch, GitHub is ahead, or you have commits of your own waiting. The log says which.

To set the schedule up on another PC, run this in PowerShell from the repo folder:

```powershell
$action = New-ScheduledTaskAction -Execute "$PWD\pipeline\weekly.cmd"
$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday -At 9am
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
Register-ScheduledTask "MMA Preds weekly" -Action $action -Trigger $trigger -Settings $settings
```

## Roadmap

### Data
- [x] **Scrape ufcstats.com:** upcoming events, each event's bouts, and each fighter's page.
- [x] **Add new fights every week,** without duplicates.
- [x] **Fill the gap** after March 28, 2026.
- [x] **Build the fighter stats from scratch,** from earlier fights only, so training and weekly predictions use the same definitions.
- [x] **Match fighter names** between ufcstats, ufc.com and the odds API.
- [ ] **Debuts:** predict fights where someone has no earlier UFC fight.
- [x] **Odds after March 2026,** from ufc.com's past event pages.

### Automation
- [x] **Run weekly** on my PC with Windows Task Scheduler.
- [ ] **Odds API key:** get one and put it in `.env`, to average many bookmakers instead of using ufc.com's odds.
- [x] **Publish automatically:** commit and push `web/data/` after each run.
- [x] **Score past cards:** compare `web/data/cards/` with the results.
- [ ] **Retrain** every few months as new fights are added.

### Website
- [x] Create the Next.js app in `web/`.
- [ ] Deploy it on Vercel (Root Directory: `web`).
- [x] Feed the home page from `predictions.json` instead of the sample data.
- [x] **Home:** the next card with the stats + odds pick for every fight.
- [x] **Past cards:** every 2026 card by month, with each fight's picks and result.
- [ ] **Fight page:** both fighters' career stats side by side.
- [x] **About page:** who made it, the numbers and how it works.
- [x] **Disclaimer** on every page.
- [x] **Method of victory:** how each fight could end.

### Model ideas (from the presentation)
- [ ] **Zero chances:** give fighters with no UFC knockouts a small chance instead of zero.
- [ ] **Fight history:** opponent quality, earlier fights between the same two fighters, time off.
- [ ] **Defense:** how hard the opponent is to hit or take down.
- [ ] **Fight-night weight:** fighters weigh about the same at weigh-ins but rehydrate differently.

### Later
- [ ] **Matchup simulator:** pick any two fighters and run the Markov chain for a "what if" fight. Not for now.

## Disclaimer

For entertainment and educational purposes only. **This is not betting advice.** This project is not affiliated with the UFC. The predictions were about 71% accurate on past fights, and accuracy doesn't mean a bet would make money: the bookmakers' cut is built into the odds, and this model was never tested for profit.

## Credits

- **Paper:** Holmes, B., McHale, I. G. and Żychaluk, K. (2023). A Markov chain model for forecasting results of mixed martial arts contests. *International Journal of Forecasting*, 39(2), 623–640. https://doi.org/10.1016/j.ijforecast.2022.01.007
- **Fight stats:** [ufcstats.com](https://www.ufcstats.com), the official UFC stats site. Every fight result and fighter stat comes from there. `pipeline/scrape_ufcstats.py` reads the new ones each week.
- **Past fights:** [Greco1899/scrape_ufc_stats](https://github.com/Greco1899/scrape_ufc_stats), a ufcstats.com scraper that publishes its results as CSVs. I used those CSVs to fill in every fight since 1993 instead of opening 9,000 pages. Not redistributed in this repo.
- **Past odds and the class project's data:** [Ultimate UFC Dataset](https://www.kaggle.com/datasets/mdabbert/ultimate-ufc-dataset) by mdabbert, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Not redistributed in this repo, it's downloaded with kagglehub.
- **Photos, flags, rankings and current odds:** [ufc.com](https://www.ufc.com). The photos belong to the UFC. [The Odds API](https://the-odds-api.com) is an optional second source for odds.
- **Course:** CS-545 Data Science, DigiPen Institute of Technology, Prof. Barnabas Bede.

## License

- [ ] Pick a license for the code (MIT is the usual choice) and add a `LICENSE` file.
