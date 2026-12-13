import { Link } from 'react-router-dom';
import { deleteRecommendation, updateRecommendation } from '../db/db';
import { STATUSES, STATUS_LABELS, type Status, type Trip } from '../db/types';
import type { Scored } from '../hooks';
import ScoreBadge from './ScoreBadge';
import StarRating from './StarRating';

interface Props {
  rec: Scored;
  compact?: boolean;
  /** When given, the card links to the trip it belongs to. */
  trip?: Trip;
}

export default function RecCard({ rec, compact = false, trip }: Props) {
  const id = rec.id!;
  const place = [rec.location, rec.country].filter(Boolean).join(', ');

  return (
    <article className={`card rec status-${rec.status}`}>
      <div className="rec-head">
        <div>
          <h3>
            <Link to={`/recommendations/${id}`}>{rec.title}</Link>
          </h3>
          <div className="muted small">
            <span className="kind">{rec.kind}</span>
            {place && <> · {place}</>}
            {rec.bestTime && <> · best {rec.bestTime}</>}
            {rec.budget && <> · {rec.budget}</>}
            {rec.source === 'claude' && <> · from Claude</>}
            {trip && (
              <>
                {' · '}
                <Link to={`/trips/${trip.id}`}>{trip.name}</Link>
              </>
            )}
          </div>
        </div>
        <ScoreBadge match={rec.match} />
      </div>

      {rec.description && <p>{rec.description}</p>}
      {!compact && rec.whyForMe && (
        <p className="why">
          <strong>Why you:</strong> {rec.whyForMe}
        </p>
      )}
      {!compact && rec.match.warnings.length > 0 && (
        <p className="warn small">⚠ {rec.match.warnings.join(' · ')}</p>
      )}

      {rec.tags.length > 0 && (
        <div className="tags">
          {rec.tags.map((t) => (
            <span key={t} className="chip">
              {t}
            </span>
          ))}
        </div>
      )}

      {!compact && (
        <div className="rec-actions">
          <select
            aria-label="Status"
            value={rec.status}
            onChange={(e) => updateRecommendation(id, { status: e.target.value as Status })}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
          <StarRating value={rec.rating} onChange={(rating) => updateRecommendation(id, { rating })} />
          <span className="spacer" />
          {rec.link && (
            <a href={rec.link} target="_blank" rel="noreferrer">
              Website ↗
            </a>
          )}
          <Link to={`/recommendations/${id}`}>Edit</Link>
          <button
            type="button"
            className="link danger"
            onClick={() => confirm(`Delete "${rec.title}"?`) && deleteRecommendation(id)}
          >
            Delete
          </button>
        </div>
      )}
    </article>
  );
}
