import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { emptyDraft, emptyProfile } from './types';
import { TravelDB, addRecommendation, exportBackup, getProfile, importBackup, saveProfile } from './db';

describe('database', () => {
  it('saves profile, recommendations and round-trips a backup', async () => {
    const a = new TravelDB('test-a');
    await saveProfile({ ...emptyProfile(), name: 'Me', interests: [' Hiking ', 'hiking'] }, a);
    await addRecommendation({ ...emptyDraft(), title: 'Lisbon', tags: ['Food'] }, a);
    expect((await getProfile(a)).interests).toEqual(['hiking']);

    const backup = await exportBackup(a);
    const b = new TravelDB('test-b');
    const res = await importBackup(JSON.parse(JSON.stringify(backup)), 'replace', b);
    expect(res).toEqual({ profile: true, trips: 0, recommendations: 1 });
    const [rec] = await b.recommendations.toArray();
    expect(rec.title).toBe('Lisbon');
    expect(rec.tags).toEqual(['food']);
    expect(await b.recommendations.where('tags').equals('food').count()).toBe(1);
  });

  it('rejects files that are not backups', async () => {
    await expect(importBackup({ foo: 1 }, 'merge', new TravelDB('test-c'))).rejects.toThrow();
  });
});

describe('upgrade from version 1', () => {
  it('moves existing recommendations to the general wishlist', async () => {
    const { default: Dexie } = await import('dexie');
    const old = new Dexie('upgrade-test');
    old.version(1).stores({ profile: 'id', recommendations: '++id, title, kind, status, country, source, createdAt, updatedAt, *tags' });
    await old.table('recommendations').add({ ...emptyDraft(), tripId: undefined, title: 'Old item', createdAt: 1, updatedAt: 1 });
    old.close();

    const upgraded = new TravelDB('upgrade-test');
    const [rec] = await upgraded.recommendations.toArray();
    expect(rec.title).toBe('Old item');
    expect(rec.tripId).toBe(0);
    expect(await upgraded.trips.count()).toBe(0);
  });
});
