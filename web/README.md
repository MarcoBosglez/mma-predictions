# Website (Next.js on Vercel)

The Mantis site: this week's card with our pick for every fight, how accurate our picks have been, every 2026 card with its picks and results, and a page for each of those fights. English and Spanish.

The job in `pipeline/` writes `data/` and pushes it, every Monday and on fight weekends; every push makes Vercel rebuild the site.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # production build + type-check
npm run lint
```

To deploy, import the repo on Vercel and set **Root Directory** to `web`.

## Showing up on Google

Every page has its own title, description and link preview, and `/sitemap.xml` lists them all in both languages. New cards add themselves. The home page is always "UFC Predictions | Mantis", and the text under it is the next card with our picks for its two biggest fights. After the first deploy:

1. With a custom domain, add `NEXT_PUBLIC_SITE_URL` (like `https://mydomain.com`) in Vercel → Settings → Environment Variables. Without one, the Vercel address is used.
2. Add the site in [Google Search Console](https://search.google.com/search-console) with "URL prefix", pick the "HTML tag" option, and save the code inside `content="..."` as `GOOGLE_SITE_VERIFICATION` in Vercel.
3. Redeploy, press Verify, and submit `sitemap.xml` under Sitemaps.

## Structure

```
data/               written by the weekly job, don't edit by hand
  predictions.json    the next card
  cards/              a copy of each card's predictions, kept after the event
  results.json        past cards since 2023, one event per line, every fight on the card
  details.json        2026 fights: both fighters' stats and last five fights going in, and how it could end. One fight per line
  fighters.json       photo and flag links for the fighters on past cards
  numbers.json        the counts on the About page
src/
  app/              routes; colors and fonts in globals.css
    /                 the next card, and how accurate the model has been
    /past             2026 cards by month
    /past/[id]        one card: each fight's picks and result (id = "ufc-335-oliveira-vs-lopes-2026")
    /fights/[id]      one fight: chances, how it could end, both fighters' stats (id = "yair-rodriguez-vs-steve-garcia-2027-01-16")
    /about            who made it, the numbers, how it works, our picks next to the odds
    /es/...           the same pages in Spanish
    sitemap.ts, robots.ts, opengraph-image.tsx   for Google and link previews
  proxy.ts          the /es addresses
  components/
    chrome/         header, logo, notice, footer
    home/           the home page sections
    past/           the past cards list and event page
    fight/          a fight's page, and what it shares with the cards: fighter-panel (photo and color),
                    pick-summary (our pick or the winner), fight-card and fight-hero
    about/          the About page
    ui/             tags, flags, photos, buttons shared by the pages
    providers/      language
  data/
    notes.ts        your own comments on fights, written by hand
  lib/
    data/           reads data/*.json into typed shapes
    derive.ts       tags, picks, right or wrong, and accuracy
    seo.ts          what search engines read: titles, descriptions, languages
    site.ts         the site's name and address
    i18n/           EN/ES dictionaries, and server.ts, which picks the language
```

- **Colors:** green is the site itself (menu, buttons, links, background) and the winner of a fight, orange is our pick and how it did, blue is the betting odds and the "Not a betting site" notice. The main event and co-main tags are cream, so the winner stays the brightest green on a card. A fighter's panel is orange while they're our pick; after the fight the winner's turns green and the loser's photo gray. Every color comes with a word or a ✓/✗ too, for color-blind visitors.
- **After a card:** the home page keeps it until Monday, with its winners, and then moves on to the next one.
- **Text:** every visible string is in `src/lib/i18n/dictionaries/`. Add it to `types.ts`, `en.ts` and `es.ts`.
- **Language:** Spanish in Spanish-speaking countries and English elsewhere, from Vercel's IP country header. The toggle is saved in a cookie and wins. On localhost there's no country, so it starts in English. `/es` addresses are always in Spanish, so Google can find that version too.
- **Language button:** shows the flag of the version you're reading, US or Mexican. The two files in `public/flags/` are from [country-flag-icons](https://gitlab.com/catamphetamine/country-flag-icons) (MIT).
- **How it could end:** each fighter's chance split into KO, submission and decision by the model. The six numbers always add up to 100, and none is ever 0.
- **Fight pages:** the next card's stats come from `predictions.json` and past fights' from `details.json`, as they were before the fight. So do both fighters' last five fights, with each opponent's ranking that night. The address has the date because some pairs fight twice.
- **Editor's notes:** to comment on a fight, add it to `src/data/notes.ts`; the steps are at the top of that file. A button next to our pick's name opens it in a chat bubble. Notes go online when you commit and push; the weekly job doesn't touch them.
- **Debuts** have a pick too, from the fighter's fights outside the UFC. The card says so, because those picks miss more often.
- **Photos and flags** load straight from ufc.com by URL; nothing is stored here. If a photo fails, a silhouette shows.
- **Backtest:** past cards marked "backtest" were scored after the fact, each one by a model trained only on the fights before it. Cards predicted before the event have no mark.
- **Score:** a fight counts when it has a winner, a pick and betting odds. The event page still shows the others, and says why they don't count.
- **How far back:** `PAST_CARDS_FROM` in `src/lib/data/index.ts`. Cards from 2023 on are in the data and count in the accuracy section: the total, the seasons and "By how sure the model was".
- **The model never uses the betting odds.** They're only there to compare: one small line on each fight, one sentence on each past card, the home page's questions and a section on the About page (`versus-odds.tsx`). The home page's chart and the list of past cards only show our own picks. In the code they're called `market`.
- **Betting odds %** is the implied probability with the margin removed, always shown as a percent.
