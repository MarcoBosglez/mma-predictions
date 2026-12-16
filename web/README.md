# Website (Next.js on Vercel)

The MMA Preds site: this week's card with the model's picks next to the market's, how accurate each has been, and past cards. English and Spanish, with a Night and a Paper theme.

The weekly job in `pipeline/` writes `data/` and pushes it; every push makes Vercel rebuild the site.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build + type-check
npm run lint
```

To deploy, import the repo on Vercel and set **Root Directory** to `web`.

## Structure

```
data/               written by the weekly job, don't edit by hand
  predictions.json    the next card
  cards/              a copy of each card's predictions, kept after the event
  results.json        past cards since 2023, one event per line
src/
  app/              routes: / and /how-it-works (stub); theme tokens in globals.css
  components/
    chrome/         header, logo placeholder, notice, footer
    home/           the home page sections
    ui/             tags, flags, photos, buttons shared by the sections
    providers/      theme and language
  lib/
    data/           reads data/*.json into typed shapes
    derive.ts       tags, picks, gaps, W/L and accuracy
    i18n/           EN/ES dictionaries, and server.ts, which picks the language
```

- **Text:** every visible string is in `src/lib/i18n/dictionaries/`. Add it to `types.ts`, `en.ts` and `es.ts`.
- **Language:** Spanish in Spanish-speaking countries and English elsewhere, from Vercel's IP country header. The toggle is saved in a cookie and wins. On localhost there's no country, so it starts in English.
- **Photos and flags** load straight from ufc.com by URL; nothing is stored here. If a photo fails, a silhouette shows.
- **Backtest:** past cards marked "backtest" were scored after the fact by a model trained only on fights through 2022. Cards predicted before the event have no mark.
- **Market %** is the implied probability with the margin removed, always shown as a percent.

## Still to build

- **Fight details:** the other models and the Markov chain's chart of how fights end. Both are already in `predictions.json`, along with each fighter's career stats.
- **How it works:** past results, the paper, the data credits.
