import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from './db/db';
import { emptyProfile, type Profile, type Recommendation } from './db/types';
import { learnTaste, matchScore, type MatchResult } from './lib/match';

export function useProfile(): Profile | undefined {
  return useLiveQuery(async () => (await db.profile.get('me')) ?? emptyProfile(), []);
}

export function useRecommendations(): Recommendation[] | undefined {
  return useLiveQuery(() => db.recommendations.orderBy('updatedAt').reverse().toArray(), []);
}

export type Scored = Recommendation & { match: MatchResult };

/** Recommendations with a live, personalised match score attached. */
export function useScoredRecommendations(): { recs: Scored[] | undefined; profile?: Profile } {
  const profile = useProfile();
  const recs = useRecommendations();
  const scored = useMemo(() => {
    if (!profile || !recs) return undefined;
    const taste = learnTaste(recs);
    return recs.map((r) => ({ ...r, match: matchScore(r, profile, taste) }));
  }, [profile, recs]);
  return { recs: scored, profile };
}
