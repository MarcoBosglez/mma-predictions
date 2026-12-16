# Website (Next.js on Vercel)

The MMA Preds site: this week's card with the model's picks next to the market's, how accurate each has been, and every 2026 card with its picks and results. English and Spanish.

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
  results.json        past cards since 2023, one event per line, every fight on the card
  fighters.json       photo and flag links for the fighters on past cards
  numbers.json        the counts on the About page
src/
  app/              routes; colors and fonts in globals.css
    /                 the next card, and how accurate the model has been
    /past             2026 cards by month
    /past/[id]        one card: each fight's picks and result (id = the ufcstats event id)
    /about            who made it, the numbers, how it works
  components/
    chrome/         header, logo placeholder, notice, footer
    home/           the home page sections
    past/           the past cards list and event page
    about/          the About page
    ui/             tags, bars, flags, photos, buttons shared by the pages
    providers/      language
  lib/
    data/           reads data/*.json into typed shapes
    derive.ts       tags, picks, gaps, W/L and accuracy
    i18n/           EN/ES dictionaries, and server.ts, which picks the language
```

- **Text:** every visible string is in `src/lib/i18n/dictionaries/`. Add it to `types.ts`, `en.ts` and `es.ts`.
- **Language:** Spanish in Spanish-speaking countries and English elsewhere, from Vercel's IP country header. The toggle is saved in a cookie and wins. On localhost there's no country, so it starts in English.
- **Language button:** shows the flag of the version you're reading, US or Mexican. The two files in `public/flags/` are from [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons) (MIT).
- **How it could end:** the simulator's KO, submission and decision split, blended with the weight class's average and scaled to the model's pick, so the six numbers always add up to 100. See `mma/methods.py`.
- **Photos and flags** load straight from ufc.com by URL; nothing is stored here. If a photo fails, a silhouette shows.
- **Backtest:** past cards marked "backtest" were scored after the fact by a model trained only on fights through 2022. Cards predicted before the event have no mark.
- **Score:** a fight counts when it has a winner and a number from both the model and the market. The event page still shows the others, and says why they don't count.
- **How far back:** `PAST_CARDS_FROM` in `src/lib/data/index.ts`. Cards from 2023 on are in the data and count in "By season".
- **Market %** is the implied probability with the margin removed, always shown as a percent.

## Still to build

- **Fight details:** a page per fight with each fighter's career stats. They're already in `predictions.json`.
