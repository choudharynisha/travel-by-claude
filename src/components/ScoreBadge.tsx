import type { MatchResult } from '../lib/match';

export default function ScoreBadge({ match }: { match: MatchResult }) {
  const tone = match.score >= 70 ? 'high' : match.score >= 45 ? 'mid' : 'low';
  const title = [...match.reasons, ...match.warnings].join('\n');
  return (
    <span className={`score score-${tone}`} title={title}>
      {match.score}% match
    </span>
  );
}
