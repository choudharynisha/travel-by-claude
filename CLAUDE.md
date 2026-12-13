# Travel by Claude

React + Vite + TypeScript site for a personal database of travel recommendations.
Data lives in the browser (IndexedDB via Dexie, `src/db/db.ts`); trips can also be defined
as JSON files in `trips/`, which the site loads on start-up (`syncTripFiles`).

## When the user gives a trip prompt

When the user describes a trip (e.g. "a week in Japan in April, food and hiking"), create a
**new database for that trip**: a new file `trips/<slug>.json` following `trips/README.md`.

1. Pick a short, descriptive kebab-case slug that isn't already used in `trips/`.
2. Put the user's request, word for word, in `"prompt"`; fill `name`, `destination`, `dates`.
3. Write roughly 8–15 recommendations that are specific and real, with a mix of kinds
   (places, activities, food, stays). Give each a stable `key` (kebab-case of the title).
   Fill `neighborhood`, `address`, `hours`, `cost` and `whyForMe` for each, and set `hiddenGem` for
   off-the-beaten-path picks (the site builds the Google Maps link from title + address).
   Only include a `link` you are confident is the official site; otherwise leave it `""`.
4. To add to an existing trip, append new items to its file. Never rename existing `key`s, and
   don't delete items. The browser keeps the user's own edits and deletions.
5. Do not add trips or sample data the user didn't ask for.
6. Run `npm test` (it checks every trip file) and `npm run build`, then commit and push.

## Commands

- `npm run dev`: dev server
- `npm test`: unit tests, including validation of `trips/*.json`
- `npm run build`: type-check and build the static site into `dist/`
