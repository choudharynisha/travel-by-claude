import { Link } from 'react-router-dom';
import { deleteRecommendation, updateRecommendation } from '../db/db';
import { KIND_ICONS, KIND_LABELS, STATUSES, STATUS_LABELS, mapsLink, type Status, type Trip } from '../db/types';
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
  const place = rec.neighborhood || [rec.location, rec.country].filter(Boolean).join(', ');
  const maps = mapsLink(rec);

  return (
    <article className={`card rec status-${rec.status}`}>
      <div className="rec-head">
        <div>
          <h3>
            <Link to={`/recommendations/${id}`}>{rec.title}</Link>
            {rec.hiddenGem && (
              <span className="gem" title="Hidden gem">
                💎 Hidden gem
              </span>
            )}
          </h3>
          <div className="muted small">
            <span className="kind">
              {KIND_ICONS[rec.kind] ?? ''} {KIND_LABELS[rec.kind] ?? rec.kind}
            </span>
            {place && <> · {place}</>}
            {rec.bestTime && <> · ⏰ {rec.bestTime}</>}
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
          <strong>Why I recommend it:</strong> {rec.whyForMe}
        </p>
      )}
      {!compact && (rec.address || rec.hours || rec.cost) && (
        <dl className="facts">
          {rec.address && (
            <div>
              <dt>📍 Address</dt>
              <dd>
                {maps ? (
                  <a href={maps} target="_blank" rel="noreferrer">
                    {rec.address}
                  </a>
                ) : (
                  rec.address
                )}
              </dd>
            </div>
          )}
          {rec.hours && (
            <div>
              <dt>🕒 Hours</dt>
              <dd>{rec.hours}</dd>
            </div>
          )}
          {rec.cost && (
            <div>
              <dt>💵 Cost</dt>
              <dd>{rec.cost}</dd>
            </div>
          )}
        </dl>
      )}
      {!compact && rec.notes && (
        <p className="my-notes small">
          <strong>My notes:</strong> {rec.notes}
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
          {maps && (
            <a className="btn small-btn" href={maps} target="_blank" rel="noreferrer">
              Google Maps ↗
            </a>
          )}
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
