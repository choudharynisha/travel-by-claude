# Travel by Claude

A React app for building a persistent, personal database of travel recommendations, scored
against your interests and what you've enjoyed before.

## Features

- **Trips**: each trip is its own database of recommendations, with the request it came from,
  destination, dates and notes. Give Claude Code a trip prompt and it writes
  `trips/<slug>.json` (format in [`trips/README.md`](trips/README.md)). The site loads new trips
  and new items on start-up and never overwrites your own edits. You can also create trips in
  the site, directly or from Ask Claude.
- **Preferences**: interests, travel styles, climates, things to avoid, budget, pace, dietary and
  accessibility needs.
- **Everything**: one list across all trips and your general wishlist. Places, activities, food, stays and events, each with a status (Idea → Want to go →
  Planned → Been there / Not for me), tags, best time to go, a link and notes. Search, filter by
  trip, status, kind or tag, and sort by match.
- **Personal match scores**: every item is scored 0–100% against your preferences. Ratings you
  give and items you mark "Not for me" teach the scorer which themes you like. Hover a score to see why.
- **Ask Claude**: builds a prompt from your profile, history and what you're after (it lists what's
  already saved so Claude doesn't repeat it). Paste it into Claude, paste the JSON reply back, and
  pick which ideas to save.
- **Backup**: data is stored in the browser's IndexedDB (via [Dexie](https://dexie.org)). Export
  and import JSON backups to keep it safe or move it to another device.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # unit tests (scoring, prompt parsing, database)
npm run build    # static site in dist/
```

The build is a static site with relative paths and hash routing, so `dist/` can be hosted
anywhere (GitHub Pages, Netlify, or opened locally through `npm run preview`).

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` tests, builds and publishes the site on every push to `main`.
It's then live at https://choudharynisha.github.io/travel-by-claude/. One-time setup: in the
repo's **Settings → Pages**, set **Source** to **GitHub Actions**.

## Project layout

```
src/
  db/        data types and the IndexedDB database (profile, trips, recommendations, backup)
  lib/       match scoring and the Claude prompt builder / reply parser
  components/ tag input, star rating, score badge, recommendation card
  pages/     Home, Trips, Trip detail, Everything, editor, Ask Claude, Preferences, Backup
trips/       one JSON file per trip, written by Claude Code from your prompts
```
