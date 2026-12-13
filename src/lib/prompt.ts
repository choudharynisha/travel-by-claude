import { normalizeTags } from '../db/db';
import {
  BUDGETS,
  KINDS,
  NO_TRIP,
  type Budget,
  type Kind,
  type Profile,
  type Recommendation,
  type RecommendationDraft,
  type Trip,
} from '../db/types';
import { learnTaste } from './match';

const list = (items: string[]) => (items.length ? items.join(', ') : '(none given)');

export function buildPrompt(
  profile: Profile,
  existing: Recommendation[],
  request: string,
  count: number,
  trip?: Trip,
): string {
  const taste = learnTaste(existing);
  const loved = [...taste.learned].filter(([, w]) => w > 0).map(([t]) => t);
  const disliked = [...taste.learned].filter(([, w]) => w < 0).map(([t]) => t);
  const visited = existing.filter((r) => r.status === 'visited');
  // For a trip, only that trip's items need de-duplicating.
  const known = existing
    .filter((r) => !trip || r.tripId === trip.id)
    .map((r) => [r.title, r.location].filter(Boolean).join(' — '));
  const tripInfo = trip
    ? `\n## The trip: ${trip.name}\n` +
      [
        trip.destination && `- Destination: ${trip.destination}`,
        trip.dates && `- Dates: ${trip.dates}`,
        trip.prompt && trip.prompt !== request.trim() && `- Original brief: ${trip.prompt}`,
        trip.notes && `- Notes: ${trip.notes}`,
      ]
        .filter(Boolean)
        .join('\n') +
      '\n'
    : '';

  return `You are my personal travel advisor. Recommend ${count} travel ideas tailored to me.

## What I'm looking for
${request.trim() || trip?.prompt || 'Surprise me with ideas that suit my profile.'}
${tripInfo}
## About me
- Home base: ${profile.homeBase || '(not given)'}
- Interests: ${list(profile.interests)}
- Travel styles: ${list(profile.travelStyles)}
- Favourite climates: ${list(profile.climates)}
- Please avoid: ${list(profile.avoid)}
- Budget: ${profile.budget}
- Pace: ${profile.pace}
- Dietary needs: ${profile.dietary || '(none)'}
- Accessibility needs: ${profile.accessibility || '(none)'}
${profile.notes ? `- Other notes: ${profile.notes}\n` : ''}
## What my history says
- Themes I've loved: ${list(loved)}
- Themes I didn't enjoy: ${list(disliked)}
- Places I've been: ${list(visited.map((r) => `${r.title}${r.rating ? ` (${r.rating}/5)` : ''}`))}

## Already on ${trip ? 'this trip' : 'my list'} (do not repeat these)
${known.length ? known.map((k) => `- ${k}`).join('\n') : '(nothing yet)'}

## Response format
Reply with ONLY a JSON array (no prose before or after). Each item:
{
  "title": string,              // name of the place / activity / restaurant
  "kind": ${KINDS.map((k) => `"${k}"`).join(' | ')},
  "location": string,           // city or region
  "country": string,
  "neighborhood": string,       // neighbourhood or town, e.g. "North Park"
  "address": string,            // street address
  "hours": string,              // typical opening hours, e.g. "Daily 7am–3pm"
  "cost": string,               // estimated cost, e.g. "$15–25 per person" or "Free"
  "hiddenGem": boolean,         // true if it's off the usual tourist path
  "description": string,        // 1–2 sentences
  "whyForMe": string,           // why it fits MY profile specifically
  "tags": string[],             // 3–6 short lowercase tags, reuse my interest words where they apply
  "bestTime": string,           // e.g. "April–June"
  "budget": ${BUDGETS.map((b) => `"${b}"`).join(' | ')},
  "link": string                // an official website if you are confident, else ""
}`;
}

/** Pull a JSON array out of a reply that may be wrapped in prose or code fences. */
function extractJsonArray(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf('[');
  const end = body.lastIndexOf(']');
  if (start === -1 || end <= start) {
    // Maybe a single object, or {"recommendations": [...]}
    const os = body.indexOf('{');
    const oe = body.lastIndexOf('}');
    if (os === -1 || oe <= os) throw new Error("Couldn't find any JSON in that reply.");
    const obj = JSON.parse(body.slice(os, oe + 1));
    if (Array.isArray(obj?.recommendations)) return obj.recommendations;
    return [obj];
  }
  return JSON.parse(body.slice(start, end + 1));
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

export function parseClaudeReply(text: string): RecommendationDraft[] {
  let raw: unknown;
  try {
    raw = extractJsonArray(text);
  } catch (e) {
    throw new Error(
      e instanceof SyntaxError ? `That reply isn't valid JSON: ${e.message}` : (e as Error).message,
    );
  }
  if (!Array.isArray(raw)) throw new Error('Expected a JSON array of recommendations.');

  const drafts: RecommendationDraft[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const title = str(o.title) || str(o.name);
    if (!title) continue;
    const kind = KINDS.includes(o.kind as Kind) ? (o.kind as Kind) : 'other';
    const budget = BUDGETS.includes(o.budget as Budget) ? (o.budget as Budget) : '';
    const tags = Array.isArray(o.tags)
      ? normalizeTags(o.tags.filter((t): t is string => typeof t === 'string'))
      : [];
    drafts.push({
      title,
      kind,
      location: str(o.location) || str(o.city),
      country: str(o.country),
      neighborhood: str(o.neighborhood),
      address: str(o.address),
      hours: str(o.hours),
      cost: str(o.cost),
      mapsUrl: '',
      hiddenGem: o.hiddenGem === true,
      description: str(o.description),
      whyForMe: str(o.whyForMe) || str(o.why),
      tags,
      bestTime: str(o.bestTime),
      budget,
      link: /^https?:\/\//.test(str(o.link)) ? str(o.link) : '',
      status: 'idea',
      rating: 0,
      notes: '',
      source: 'claude',
      tripId: NO_TRIP,
    });
  }
  if (!drafts.length) throw new Error('No recommendations with a title were found in that reply.');
  return drafts;
}
