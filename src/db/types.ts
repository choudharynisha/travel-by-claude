export type Budget = 'shoestring' | 'moderate' | 'comfort' | 'luxury';
export type Pace = 'relaxed' | 'balanced' | 'packed';

export const BUDGETS: Budget[] = ['shoestring', 'moderate', 'comfort', 'luxury'];
export const PACES: Pace[] = ['relaxed', 'balanced', 'packed'];

export interface Profile {
  id: 'me';
  name: string;
  homeBase: string;
  /** Things you love: "hiking", "street food", "architecture"... */
  interests: string[];
  /** How you like to travel: "slow travel", "road trips", "solo"... */
  travelStyles: string[];
  /** Things to steer clear of: "crowds", "nightlife"... */
  avoid: string[];
  climates: string[];
  budget: Budget;
  pace: Pace;
  dietary: string;
  accessibility: string;
  notes: string;
  updatedAt: number;
}

export type Kind =
  | 'restaurant'
  | 'coffee'
  | 'attraction'
  | 'activity'
  | 'shopping'
  | 'event'
  | 'food'
  | 'destination'
  | 'stay'
  | 'other';
export const KINDS: Kind[] = [
  'restaurant',
  'coffee',
  'attraction',
  'activity',
  'shopping',
  'event',
  'food',
  'destination',
  'stay',
  'other',
];
export const KIND_LABELS: Record<Kind, string> = {
  restaurant: 'Restaurants',
  coffee: 'Coffee',
  attraction: 'Attractions',
  activity: 'Activities',
  shopping: 'Shopping',
  event: 'Events',
  food: 'Food & drink',
  destination: 'Places',
  stay: 'Stays',
  other: 'Other',
};
export const KIND_ICONS: Record<Kind, string> = {
  restaurant: '🍽️',
  coffee: '☕',
  attraction: '🏛️',
  activity: '🥾',
  shopping: '🛍️',
  event: '🎟️',
  food: '🌮',
  destination: '📍',
  stay: '🛏️',
  other: '✨',
};

export type Status = 'idea' | 'want' | 'planned' | 'visited' | 'skipped';
export const STATUSES: Status[] = ['idea', 'want', 'planned', 'visited', 'skipped'];
export const STATUS_LABELS: Record<Status, string> = {
  idea: 'Idea',
  want: 'Want to go',
  planned: 'Planned',
  visited: 'Been there',
  skipped: 'Not for me',
};

export type Source = 'manual' | 'claude';

/** A trip groups its own recommendations. 0 means "not part of a trip" (general wishlist). */
export const NO_TRIP = 0;

export interface Trip {
  id?: number;
  /** Stable identifier; matches the file name for trips defined in the repo's trips/ folder. */
  slug: string;
  name: string;
  /** The request this trip was created from. */
  prompt: string;
  destination: string;
  dates: string;
  notes: string;
  /** 'repo' = loaded from trips/<slug>.json, 'local' = created in the browser. */
  origin: 'repo' | 'local';
  /** Keys of repo recommendations you deleted, so they aren't re-added on the next load. */
  dismissed: string[];
  /** A deleted repo trip is kept as a hidden marker so it isn't re-imported. */
  deleted: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Recommendation {
  id?: number;
  tripId: number;
  /** Stable key for recommendations that come from a repo trip file. */
  key?: string;
  title: string;
  kind: Kind;
  location: string;
  country: string;
  /** Neighbourhood or town within the destination, used to browse by area. */
  neighborhood: string;
  /** Street address, used for the Google Maps link. */
  address: string;
  /** Opening hours as free text, e.g. "Daily 7am–3pm". */
  hours: string;
  /** Estimated cost as free text, e.g. "$15–25 per person". */
  cost: string;
  /** Optional Google Maps URL; when empty one is built from the title and address. */
  mapsUrl: string;
  /** Off the usual tourist path. */
  hiddenGem: boolean;
  description: string;
  /** Why this suits you specifically. */
  whyForMe: string;
  tags: string[];
  bestTime: string;
  budget: Budget | '';
  link: string;
  status: Status;
  /** Your own rating 0–5 (0 = unrated). Feeds back into match scoring. */
  rating: number;
  notes: string;
  source: Source;
  createdAt: number;
  updatedAt: number;
}

export type RecommendationDraft = Omit<Recommendation, 'id' | 'createdAt' | 'updatedAt'>;

export function emptyProfile(): Profile {
  return {
    id: 'me',
    name: '',
    homeBase: '',
    interests: [],
    travelStyles: [],
    avoid: [],
    climates: [],
    budget: 'moderate',
    pace: 'balanced',
    dietary: '',
    accessibility: '',
    notes: '',
    updatedAt: 0,
  };
}

export function emptyDraft(): RecommendationDraft {
  return {
    title: '',
    kind: 'attraction',
    location: '',
    country: '',
    neighborhood: '',
    address: '',
    hours: '',
    cost: '',
    mapsUrl: '',
    hiddenGem: false,
    description: '',
    whyForMe: '',
    tags: [],
    bestTime: '',
    budget: '',
    link: '',
    status: 'idea',
    rating: 0,
    notes: '',
    source: 'manual',
    tripId: NO_TRIP,
  };
}

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'trip'
  );
}

/** A Google Maps link for a recommendation: its own mapsUrl, else a search for its name and address. */
export function mapsLink(
  rec: Partial<Pick<Recommendation, 'mapsUrl' | 'title' | 'address' | 'neighborhood' | 'location'>>,
): string {
  if (rec.mapsUrl && /^https?:\/\//.test(rec.mapsUrl)) return rec.mapsUrl;
  const where = rec.address || [rec.neighborhood, rec.location].filter(Boolean).join(', ');
  const query = [rec.title, where].filter(Boolean).join(', ');
  return query ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}` : '';
}
