import Dexie, { type EntityTable } from 'dexie';
import {
  BUDGETS,
  KINDS,
  NO_TRIP,
  STATUSES,
  emptyDraft,
  emptyProfile,
  slugify,
  type Budget,
  type Kind,
  type Profile,
  type Recommendation,
  type RecommendationDraft,
  type Status,
  type Trip,
} from './types';

export class TravelDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>;
  recommendations!: EntityTable<Recommendation, 'id'>;
  trips!: EntityTable<Trip, 'id'>;

  constructor(name = 'travel-by-claude') {
    super(name);
    this.version(1).stores({
      profile: 'id',
      // *tags is a multi-entry index so we can query by tag.
      recommendations: '++id, title, kind, status, country, source, createdAt, updatedAt, *tags',
    });
    this.version(2)
      .stores({
        recommendations:
          '++id, tripId, key, title, kind, status, country, source, createdAt, updatedAt, *tags',
        trips: '++id, &slug, updatedAt',
      })
      .upgrade((tx) =>
        tx
          .table('recommendations')
          .toCollection()
          .modify((r) => {
            if (r.tripId === undefined) r.tripId = NO_TRIP;
          }),
      );
    // Version 3 adds neighborhood, address, hours, cost, mapsUrl and hiddenGem (not indexed).
    this.version(3)
      .stores({})
      .upgrade((tx) =>
        tx
          .table('recommendations')
          .toCollection()
          .modify((r) => {
            for (const f of DETAIL_FIELDS) if (typeof r[f] !== 'string') r[f] = '';
            if (typeof r.hiddenGem !== 'boolean') r.hiddenGem = false;
          }),
      );
  }
}

/** Free-text detail fields added in version 3. */
const DETAIL_FIELDS = ['neighborhood', 'address', 'hours', 'cost', 'mapsUrl'] as const;

/** Text fields a trip file can fill in on an existing item when the item has them blank. */
const FILLABLE_FIELDS = [
  'location',
  'country',
  'description',
  'whyForMe',
  'bestTime',
  'link',
  ...DETAIL_FIELDS,
] as const;

export const db = new TravelDB();

export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags.map(normalizeTag).filter(Boolean))];
}

/* ---------- Profile ---------- */

export async function getProfile(database: TravelDB = db): Promise<Profile> {
  return (await database.profile.get('me')) ?? emptyProfile();
}

export async function saveProfile(profile: Profile, database: TravelDB = db) {
  await database.profile.put({
    ...profile,
    interests: normalizeTags(profile.interests),
    travelStyles: normalizeTags(profile.travelStyles),
    avoid: normalizeTags(profile.avoid),
    climates: normalizeTags(profile.climates),
    updatedAt: Date.now(),
  });
}

/* ---------- Recommendations ---------- */

export async function addRecommendation(draft: RecommendationDraft, database: TravelDB = db) {
  const now = Date.now();
  return database.recommendations.add({
    ...draft,
    tags: normalizeTags(draft.tags),
    createdAt: now,
    updatedAt: now,
  });
}

export async function addRecommendations(drafts: RecommendationDraft[], database: TravelDB = db) {
  const now = Date.now();
  return database.recommendations.bulkAdd(
    drafts.map((d, i) => ({ ...d, tags: normalizeTags(d.tags), createdAt: now + i, updatedAt: now + i })),
  );
}

export async function updateRecommendation(
  id: number,
  changes: Partial<RecommendationDraft>,
  database: TravelDB = db,
) {
  const patch = { ...changes, updatedAt: Date.now() };
  if (changes.tags) patch.tags = normalizeTags(changes.tags);
  await database.recommendations.update(id, patch);
}

export async function deleteRecommendation(id: number, database: TravelDB = db) {
  await database.transaction('rw', database.recommendations, database.trips, async () => {
    const rec = await database.recommendations.get(id);
    if (!rec) return;
    // Remember deleted repo items so the next sync doesn't bring them back.
    if (rec.key && rec.tripId) {
      const trip = await database.trips.get(rec.tripId);
      if (trip && trip.origin === 'repo' && !trip.dismissed.includes(rec.key)) {
        await database.trips.update(trip.id!, { dismissed: [...trip.dismissed, rec.key] });
      }
    }
    await database.recommendations.delete(id);
  });
}

/* ---------- Trips ---------- */

async function uniqueSlug(base: string, database: TravelDB) {
  let slug = slugify(base);
  for (let n = 2; await database.trips.where('slug').equals(slug).count(); n++) {
    slug = `${slugify(base)}-${n}`;
  }
  return slug;
}

export async function createTrip(
  fields: Partial<Pick<Trip, 'name' | 'prompt' | 'destination' | 'dates' | 'notes'>>,
  database: TravelDB = db,
): Promise<number> {
  const now = Date.now();
  const name = fields.name?.trim() || fields.destination?.trim() || 'New trip';
  return database.trips.add({
    slug: await uniqueSlug(name, database),
    name,
    prompt: fields.prompt ?? '',
    destination: fields.destination ?? '',
    dates: fields.dates ?? '',
    notes: fields.notes ?? '',
    origin: 'local',
    dismissed: [],
    deleted: false,
    createdAt: now,
    updatedAt: now,
  }) as Promise<number>;
}

export async function updateTrip(
  id: number,
  changes: Partial<Pick<Trip, 'name' | 'prompt' | 'destination' | 'dates' | 'notes'>>,
  database: TravelDB = db,
) {
  await database.trips.update(id, { ...changes, updatedAt: Date.now() });
}

/** Deletes a trip and every recommendation in it. */
export async function deleteTrip(id: number, database: TravelDB = db) {
  await database.transaction('rw', database.trips, database.recommendations, async () => {
    const trip = await database.trips.get(id);
    if (!trip) return;
    await database.recommendations.where('tripId').equals(id).delete();
    // Repo trips leave a hidden marker so the trip file isn't imported again.
    if (trip.origin === 'repo') await database.trips.update(id, { deleted: true, updatedAt: Date.now() });
    else await database.trips.delete(id);
  });
}

/* ---------- Trip files from the repo (trips/*.json) ---------- */

export interface TripFileRecommendation extends Partial<Omit<RecommendationDraft, 'tripId' | 'source'>> {
  key?: string;
  title: string;
}

export interface TripFile {
  slug?: string;
  name: string;
  prompt?: string;
  destination?: string;
  dates?: string;
  notes?: string;
  recommendations: TripFileRecommendation[];
}

const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T | ''): T | '' =>
  allowed.includes(value as T) ? (value as T) : fallback;

function draftFromFile(r: TripFileRecommendation, tripId: number, key: string): RecommendationDraft & { key: string } {
  const base = emptyDraft();
  return {
    ...base,
    key,
    tripId,
    source: 'claude',
    title: r.title,
    kind: pick<Kind>(r.kind, KINDS, 'other') as Kind,
    location: r.location ?? '',
    country: r.country ?? '',
    neighborhood: r.neighborhood ?? '',
    address: r.address ?? '',
    hours: r.hours ?? '',
    cost: r.cost ?? '',
    mapsUrl: /^https?:\/\//.test(r.mapsUrl ?? '') ? r.mapsUrl! : '',
    hiddenGem: r.hiddenGem === true,
    description: r.description ?? '',
    whyForMe: r.whyForMe ?? '',
    tags: Array.isArray(r.tags) ? r.tags : [],
    bestTime: r.bestTime ?? '',
    budget: pick<Budget>(r.budget, BUDGETS, ''),
    link: /^https?:\/\//.test(r.link ?? '') ? r.link! : '',
    status: pick<Status>(r.status, STATUSES, 'idea') as Status,
    rating: 0,
    notes: r.notes ?? '',
  };
}

/**
 * Bring trip files into the browser database. New trips and new recommendations are added.
 * For items already there, the file only fills in text fields that are still blank in the
 * browser (so details added to the file later show up); your own edits are never overwritten.
 */
export async function syncTripFiles(
  files: Record<string, TripFile>,
  database: TravelDB = db,
): Promise<{ trips: number; recommendations: number; filled: number }> {
  let tripsAdded = 0;
  let recsAdded = 0;
  let filled = 0;
  await database.transaction('rw', database.trips, database.recommendations, async () => {
    for (const [fileSlug, file] of Object.entries(files)) {
      if (!file?.name || !Array.isArray(file.recommendations)) continue;
      const slug = file.slug || fileSlug;
      let trip = await database.trips.where('slug').equals(slug).first();
      if (trip?.deleted) continue;
      const now = Date.now();
      if (!trip) {
        const id = await database.trips.add({
          slug,
          name: file.name,
          prompt: file.prompt ?? '',
          destination: file.destination ?? '',
          dates: file.dates ?? '',
          notes: file.notes ?? '',
          origin: 'repo',
          dismissed: [],
          deleted: false,
          createdAt: now,
          updatedAt: now,
        });
        trip = await database.trips.get(id);
        tripsAdded++;
      }
      const tripId = trip!.id!;
      const existing = new Map(
        (await database.recommendations.where('tripId').equals(tripId).toArray()).map((r) => [r.key, r]),
      );
      const drafts = file.recommendations
        .filter((r) => r?.title)
        .map((r) => draftFromFile(r, tripId, r.key || slugify(r.title)));
      for (const d of drafts) {
        const have = existing.get(d.key);
        if (!have) continue;
        const patch: Partial<Recommendation> = {};
        for (const f of FILLABLE_FIELDS) if (!have[f] && d[f]) patch[f] = d[f];
        if (Object.keys(patch).length) {
          await database.recommendations.update(have.id!, patch);
          filled++;
        }
      }
      const fresh = drafts.filter((d) => !existing.has(d.key) && !trip!.dismissed.includes(d.key));
      if (fresh.length) {
        await addRecommendations(fresh, database);
        recsAdded += fresh.length;
      }
    }
  });
  return { trips: tripsAdded, recommendations: recsAdded, filled };
}

/* ---------- Backup ---------- */

export interface Backup {
  app: 'travel-by-claude';
  version: 2;
  exportedAt: string;
  profile: Profile | null;
  trips: Trip[];
  recommendations: Recommendation[];
}

export async function exportBackup(database: TravelDB = db): Promise<Backup> {
  return {
    app: 'travel-by-claude',
    version: 2,
    exportedAt: new Date().toISOString(),
    profile: (await database.profile.get('me')) ?? null,
    trips: await database.trips.toArray(),
    recommendations: await database.recommendations.toArray(),
  };
}

export async function importBackup(
  data: unknown,
  mode: 'merge' | 'replace',
  database: TravelDB = db,
): Promise<{ profile: boolean; trips: number; recommendations: number }> {
  const backup = data as Partial<Backup>;
  if (!backup || backup.app !== 'travel-by-claude' || !Array.isArray(backup.recommendations)) {
    throw new Error('This file is not a Travel by Claude backup.');
  }
  const tables = [database.profile, database.recommendations, database.trips];
  return database.transaction('rw', tables, async () => {
    if (mode === 'replace') await Promise.all(tables.map((t) => t.clear()));

    let profile = false;
    if (backup.profile && (mode === 'replace' || !(await database.profile.get('me')))) {
      await database.profile.put({ ...emptyProfile(), ...backup.profile, id: 'me' });
      profile = true;
    }

    // Trips get new ids here, so remember old id -> new id for their recommendations.
    const tripIds = new Map<number, number>();
    let trips = 0;
    for (const t of backup.trips ?? []) {
      const { id: oldId, ...rest } = t;
      const same = await database.trips.where('slug').equals(rest.slug).first();
      if (same) {
        tripIds.set(oldId!, same.id!);
        continue;
      }
      tripIds.set(oldId!, (await database.trips.add(rest)) as number);
      trips++;
    }

    const recs = backup.recommendations!.map((r) => {
      const { id: _id, ...rest } = r;
      return { ...emptyDraft(), ...rest, tripId: tripIds.get(rest.tripId) ?? NO_TRIP };
    });
    await database.recommendations.bulkAdd(recs as Recommendation[]);
    return { profile, trips, recommendations: recs.length };
  });
}

export async function clearAll(database: TravelDB = db) {
  const tables = [database.profile, database.recommendations, database.trips];
  await database.transaction('rw', tables, () => Promise.all(tables.map((t) => t.clear())));
}
