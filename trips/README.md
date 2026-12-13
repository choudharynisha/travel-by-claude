# Trips

Each `<slug>.json` file in this folder is one trip's database of recommendations.
The site bundles every file here at build time and loads it into the browser database
on start-up:

- A new file adds a new trip.
- New recommendations added to an existing file appear in that trip.
- Details added to an existing item later (say, its hours) fill in fields that are still blank
  in the browser.
- Changes you make in the browser (status, rating, notes, edits) are never overwritten.
- Items or trips you delete in the browser stay deleted, even though the file still lists them.

## Format

```jsonc
{
  "slug": "lisbon-long-weekend",          // optional; defaults to the file name
  "name": "Lisbon long weekend",
  "prompt": "The request this trip came from, word for word",
  "destination": "Lisbon, Portugal",
  "dates": "May 2027, 4 days",
  "notes": "Anything that applies to the whole trip",
  "recommendations": [
    {
      "key": "time-out-market",            // stable id within the trip; never change it once published
      "title": "Time Out Market",
      "kind": "restaurant",                 // restaurant | coffee | attraction | activity | shopping | event | food | destination | stay | other
      "location": "Lisbon",                 // city or region; groups neighborhoods in the area picker
      "country": "Portugal",
      "neighborhood": "Cais do Sodré",      // used to browse by neighborhood
      "address": "Av. 24 de Julho 49, 1200-479 Lisboa",
      "hours": "Daily 10am–midnight",       // typical hours, free text
      "cost": "€10–20 per person",          // estimated cost, free text
      "mapsUrl": "",                        // optional; if blank the site builds a Google Maps search from title + address
      "hiddenGem": false,                   // true for off-the-beaten-path picks
      "description": "1–2 sentences.",
      "whyForMe": "Why it fits this traveller.",
      "tags": ["street food", "markets"],   // short, lowercase
      "bestTime": "Weekday lunch",
      "budget": "moderate",                 // shoestring | moderate | comfort | luxury
      "link": "https://…",                  // only if certain, else ""
      "status": "idea"                      // optional: idea | want | planned | visited | skipped
    }
  ]
}
```
