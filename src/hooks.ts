import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from './db/db';
import { emptyProfile, type Profile, type Recommendation, type Trip } from './db/types';
import { learnTaste, matchScore, type MatchResult } from './lib/match';

export function useProfile(): Profile | undefined {
  return useLiveQuery(async () => (await db.profile.get('me')) ?? emptyProfile(), []);
}

export function useRecommendations(): Recommendation[] | undefined {
  return useLiveQuery(() => db.recommendations.orderBy('updatedAt').reverse().toArray(), []);
}

/** Trips you haven't deleted, newest first. */
export function useTrips(): Trip[] | undefined {
  return useLiveQuery(
    async () => (await db.trips.orderBy('updatedAt').reverse().toArray()).filter((t) => !t.deleted),
    [],
  );
}

export type Scored = Recommendation & { match: MatchResult };

/**
 * Recommendations with a live, personalised match score attached.
 * Taste is always learned from your whole history; pass tripId to only return one trip's items.
 */
export function useScoredRecommendations(tripId?: number): { recs: Scored[] | undefined; profile?: Profile } {
  const profile = useProfile();
  const recs = useRecommendations();
  const scored = useMemo(() => {
    if (!profile || !recs) return undefined;
    const taste = learnTaste(recs);
    return recs
      .filter((r) => tripId === undefined || r.tripId === tripId)
      .map((r) => ({ ...r, match: matchScore(r, profile, taste) }));
  }, [profile, recs, tripId]);
  return { recs: scored, profile };
}
