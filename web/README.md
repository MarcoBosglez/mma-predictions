# Website (Next.js on Vercel)

Not created yet. To start it, from the repo root:

```bash
npx create-next-app@latest web --typescript --tailwind --app
```

Then import the repo on Vercel and set **Root Directory** to `web`.

The site only reads `public/predictions.json`, which the weekly GitHub Action rewrites.
`public/predictions.example.json` shows its shape, so you can build the pages before the pipeline works.

Pages to build:

- **Home:** the next card. One row per fight with the pick and chance from the **stats + odds** model.
- **Fight details:** the other models (stats only, decision tree, betting market, Markov chain) and the Markov chain's chart of how fights end.
- **About the model:** past results (stats alone 65%, betting favorite 69%, stats + odds 71% on 2023–2026 fights), the paper, the data credits.
- **Disclaimer** in the footer of every page (text in the main README).
