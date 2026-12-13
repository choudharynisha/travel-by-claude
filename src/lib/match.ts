import { BUDGETS, type Profile, type Recommendation } from '../db/types';

export interface TasteSignals {
  /** Tag -> weight learned from how you've rated / skipped things. */
  learned: Map<string, number>;
}

export interface MatchResult {
  score: number; // 0–100
  reasons: string[];
  warnings: string[];
}

const fuzzyHas = (haystack: string, needle: string) =>
  needle.length > 2 && haystack.includes(needle);

/**
 * Learn tag preferences from your history: highly-rated places boost their tags,
 * low ratings and "Not for me" items push their tags down.
 */
export function learnTaste(recs: Recommendation[]): TasteSignals {
  const learned = new Map<string, number>();
  const bump = (tags: string[], amount: number) => {
    for (const t of tags) learned.set(t, (learned.get(t) ?? 0) + amount);
  };
  for (const r of recs) {
    if (r.status === 'skipped') bump(r.tags, -1);
    else if (r.rating >= 4) bump(r.tags, r.rating - 3); // 4 → +1, 5 → +2
    else if (r.rating > 0 && r.rating <= 2) bump(r.tags, -1);
  }
  return { learned };
}

export function matchScore(
  rec: Pick<Recommendation, 'tags' | 'title' | 'description' | 'budget'>,
  profile: Profile,
  taste: TasteSignals = { learned: new Map() },
): MatchResult {
  const reasons: string[] = [];
  const warnings: string[] = [];
  const text = `${rec.title} ${rec.description}`.toLowerCase();
  const tags = new Set(rec.tags);

  const likes = [...profile.interests, ...profile.travelStyles, ...profile.climates];
  if (likes.length === 0 && taste.learned.size === 0) {
    return { score: 50, reasons: ['Fill in your profile to get personal scores'], warnings };
  }

  let points = 0;
  const hits = likes.filter((l) => tags.has(l) || fuzzyHas(text, l));
  if (hits.length) {
    points += Math.min(60, hits.length * 20);
    reasons.push(`Matches your interests: ${hits.join(', ')}`);
  }

  const avoided = profile.avoid.filter((a) => tags.has(a) || fuzzyHas(text, a));
  if (avoided.length) {
    points -= avoided.length * 30;
    warnings.push(`Includes things you avoid: ${avoided.join(', ')}`);
  }

  let learned = 0;
  for (const t of tags) learned += taste.learned.get(t) ?? 0;
  if (learned > 0) {
    points += Math.min(25, learned * 8);
    reasons.push('Similar to places you rated highly');
  } else if (learned < 0) {
    points += Math.max(-25, learned * 8);
    warnings.push("Similar to things you didn't enjoy");
  }

  if (rec.budget) {
    const gap = BUDGETS.indexOf(rec.budget) - BUDGETS.indexOf(profile.budget);
    if (gap <= 0) {
      points += 15;
      reasons.push('Fits your budget');
    } else {
      points -= gap * 10;
      warnings.push('Above your usual budget');
    }
  }

  // Baseline of 30 so unknowns sit in the low-middle, then clamp.
  const score = Math.max(0, Math.min(100, Math.round(30 + points)));
  return { score, reasons, warnings };
}
