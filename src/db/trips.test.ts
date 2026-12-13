import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { tripFiles } from '../tripFiles';
import { BUDGETS, KINDS, STATUSES } from './types';
import { TravelDB, deleteRecommendation, deleteTrip, syncTripFiles, updateRecommendation, type TripFile } from './db';

const file: TripFile = {
  name: 'Lisbon weekend',
  prompt: '4 days in Lisbon',
  recommendations: [
    { key: 'market', title: 'Time Out Market', kind: 'food', tags: ['Markets'] },
    { key: 'tram', title: 'Tram 28', kind: 'activity' },
  ],
};

describe('syncTripFiles', () => {
  it('adds trips once and keeps local edits and deletions', async () => {
    const d = new TravelDB('sync-1');
    expect(await syncTripFiles({ lisbon: file }, d)).toEqual({ trips: 1, recommendations: 2 });
    const trip = (await d.trips.where('slug').equals('lisbon').first())!;
    const [market, tram] = await d.recommendations.where('tripId').equals(trip.id!).sortBy('title');

    await updateRecommendation(market.id!, { rating: 5, status: 'visited' }, d);
    await deleteRecommendation(tram.id!, d);

    // Re-sync with one extra item: only the new item is added.
    const more = { ...file, recommendations: [...file.recommendations, { key: 'castle', title: 'Castelo' }] };
    expect(await syncTripFiles({ lisbon: more }, d)).toEqual({ trips: 0, recommendations: 1 });
    const recs = await d.recommendations.where('tripId').equals(trip.id!).toArray();
    expect(recs.map((r) => r.title).sort()).toEqual(['Castelo', 'Time Out Market']);
    expect(recs.find((r) => r.key === 'market')!.rating).toBe(5);
    expect(recs.find((r) => r.key === 'market')!.tags).toEqual(['markets']);
  });

  it('does not bring back a deleted repo trip', async () => {
    const d = new TravelDB('sync-2');
    await syncTripFiles({ lisbon: file }, d);
    const trip = (await d.trips.where('slug').equals('lisbon').first())!;
    await deleteTrip(trip.id!, d);
    expect(await syncTripFiles({ lisbon: file }, d)).toEqual({ trips: 0, recommendations: 0 });
    expect(await d.recommendations.count()).toBe(0);
  });
});

describe('trips/ folder', () => {
  const entries = Object.entries(tripFiles);

  it.each(entries.length ? entries : [['(none)', null]] as [string, TripFile | null][])(
    '%s is a valid trip file',
    (name: string, trip: TripFile | null) => {
      if (!trip) return;
      expect(typeof trip.name).toBe('string');
      expect(Array.isArray(trip.recommendations)).toBe(true);
      const keys = new Set<string>();
      for (const r of trip.recommendations) {
        expect(r.title, `title in ${name}`).toBeTruthy();
        if (r.key) {
          expect(keys.has(r.key), `duplicate key ${r.key} in ${name}`).toBe(false);
          keys.add(r.key);
        }
        if (r.kind) expect(KINDS).toContain(r.kind);
        if (r.budget) expect(BUDGETS).toContain(r.budget);
        if (r.status) expect(STATUSES).toContain(r.status);
      }
    },
  );
});
