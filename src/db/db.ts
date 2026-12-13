import Dexie, { type EntityTable } from 'dexie';
import {
  emptyProfile,
  type Profile,
  type Recommendation,
  type RecommendationDraft,
} from './types';

export class TravelDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>;
  recommendations!: EntityTable<Recommendation, 'id'>;

  constructor(name = 'travel-by-claude') {
    super(name);
    this.version(1).stores({
      profile: 'id',
      // *tags is a multi-entry index so we can query by tag.
      recommendations: '++id, title, kind, status, country, source, createdAt, updatedAt, *tags',
    });
  }
}

export const db = new TravelDB();

export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function normalizeTags(tags: string[]): string[] {
  return [...new Set(tags.map(normalizeTag).filter(Boolean))];
}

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
  await database.recommendations.delete(id);
}

/* ---------- Backup ---------- */

export interface Backup {
  app: 'travel-by-claude';
  version: 1;
  exportedAt: string;
  profile: Profile | null;
  recommendations: Recommendation[];
}

export async function exportBackup(database: TravelDB = db): Promise<Backup> {
  return {
    app: 'travel-by-claude',
    version: 1,
    exportedAt: new Date().toISOString(),
    profile: (await database.profile.get('me')) ?? null,
    recommendations: await database.recommendations.toArray(),
  };
}

export async function importBackup(
  data: unknown,
  mode: 'merge' | 'replace',
  database: TravelDB = db,
): Promise<{ profile: boolean; recommendations: number }> {
  const backup = data as Partial<Backup>;
  if (!backup || backup.app !== 'travel-by-claude' || !Array.isArray(backup.recommendations)) {
    throw new Error('This file is not a Travel by Claude backup.');
  }
  return database.transaction('rw', database.profile, database.recommendations, async () => {
    if (mode === 'replace') {
      await database.profile.clear();
      await database.recommendations.clear();
    }
    let profile = false;
    if (backup.profile && (mode === 'replace' || !(await database.profile.get('me')))) {
      await database.profile.put({ ...emptyProfile(), ...backup.profile, id: 'me' });
      profile = true;
    }
    const recs = backup.recommendations!.map((r) => {
      const { id: _id, ...rest } = r;
      return rest;
    });
    await database.recommendations.bulkAdd(recs as Recommendation[]);
    return { profile, recommendations: recs.length };
  });
}

export async function clearAll(database: TravelDB = db) {
  await database.transaction('rw', database.profile, database.recommendations, async () => {
    await database.profile.clear();
    await database.recommendations.clear();
  });
}
