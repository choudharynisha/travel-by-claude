import { describe, expect, it } from 'vitest';
import { emptyProfile, emptyDraft, type Recommendation } from '../db/types';
import { learnTaste, matchScore } from './match';

const profile = { ...emptyProfile(), interests: ['hiking', 'street food'], avoid: ['crowds'], budget: 'moderate' as const };
const rec = (over: Partial<Recommendation>): Recommendation => ({ ...emptyDraft(), id: 1, createdAt: 0, updatedAt: 0, ...over });

describe('matchScore', () => {
  it('rewards interest overlap and budget fit', () => {
    const m = matchScore(rec({ tags: ['hiking'], budget: 'shoestring' }), profile);
    expect(m.score).toBeGreaterThan(50);
    expect(m.reasons.join()).toContain('hiking');
  });

  it('penalises avoided things and over-budget', () => {
    const m = matchScore(rec({ tags: ['crowds'], budget: 'luxury' }), profile);
    expect(m.score).toBe(0);
    expect(m.warnings.length).toBe(2);
  });

  it('matches interests mentioned in the description', () => {
    const m = matchScore(rec({ description: 'Famous for its street food stalls' }), profile);
    expect(m.reasons.join()).toContain('street food');
  });

  it('learns from ratings and skips', () => {
    const history = [
      rec({ tags: ['wine'], status: 'visited', rating: 5 }),
      rec({ tags: ['casinos'], status: 'skipped' }),
    ];
    const taste = learnTaste(history);
    const liked = matchScore(rec({ tags: ['wine'] }), profile, taste);
    const disliked = matchScore(rec({ tags: ['casinos'] }), profile, taste);
    expect(liked.score).toBeGreaterThan(disliked.score);
  });
});
