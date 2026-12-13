# Travel by Claude

A React app for building a persistent, personal database of travel recommendations, scored
against your interests and what you've enjoyed before.

## Features

- **Preferences**: interests, travel styles, climates, things to avoid, budget, pace, dietary and
  accessibility needs.
- **My list**: places, activities, food, stays and events, each with a status (Idea → Want to go →
  Planned → Been there / Not for me), tags, best time to go, a link and notes. Search, filter by
  status, kind or tag, and sort by match.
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

## Project layout

```
src/
  db/        data types and the IndexedDB database (profile, recommendations, backup)
  lib/       match scoring and the Claude prompt builder / reply parser
  components/ tag input, star rating, score badge, recommendation card
  pages/     Home, My list, editor, Ask Claude, Preferences, Backup
```
