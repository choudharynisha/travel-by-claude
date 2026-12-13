import { useLiveQuery } from 'dexie-react-hooks';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import RecList from '../components/RecList';
import { db, deleteTrip, updateTrip } from '../db/db';
import type { Trip } from '../db/types';
import { useScoredRecommendations } from '../hooks';

type Editable = Pick<Trip, 'name' | 'destination' | 'dates' | 'prompt' | 'notes'>;

export default function TripDetail() {
  const tripId = Number(useParams().id);
  const navigate = useNavigate();
  const trip = useLiveQuery(() => db.trips.get(tripId), [tripId], null);
  const { recs } = useScoredRecommendations(tripId);
  const [editing, setEditing] = useState<Editable | null>(null);

  if (trip === null || !recs) return null;
  if (!trip || trip.deleted) {
    return (
      <p className="muted">
        This trip doesn't exist. <Link to="/trips">Back to trips</Link>
      </p>
    );
  }

  const save = async () => {
    if (!editing) return;
    await updateTrip(tripId, editing);
    setEditing(null);
  };

  const remove = async () => {
    if (!confirm(`Delete "${trip.name}" and its ${recs.length} recommendations? This cannot be undone.`)) return;
    await deleteTrip(tripId);
    navigate('/trips');
  };

  const field = (key: keyof Editable, label: string, multiline = false) => (
    <label>
      {label}
      {multiline ? (
        <textarea rows={3} value={editing![key]} onChange={(e) => setEditing({ ...editing!, [key]: e.target.value })} />
      ) : (
        <input value={editing![key]} onChange={(e) => setEditing({ ...editing!, [key]: e.target.value })} />
      )}
    </label>
  );

  return (
    <div className="stack">
      <div className="muted small">
        <Link to="/trips">← Trips</Link>
      </div>

      {editing ? (
        <div className="card stack form">
          {field('name', 'Name')}
          <div className="cols">
            {field('destination', 'Destination')}
            {field('dates', 'Dates')}
          </div>
          {field('prompt', 'Brief', true)}
          {field('notes', 'Notes', true)}
          <div className="row">
            <button className="btn primary" type="button" onClick={save}>
              Save
            </button>
            <button className="btn" type="button" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <section className="stack trip-head">
          <div className="row between">
            <h1>{trip.name}</h1>
            <div className="row">
              <Link className="btn primary" to={`/ask?trip=${tripId}`}>
                Ask Claude for more
              </Link>
              <Link className="btn" to={`/recommendations/new?trip=${tripId}`}>
                + Add
              </Link>
            </div>
          </div>
          <div className="muted">
            {[trip.destination, trip.dates].filter(Boolean).join(' · ')}
            {trip.origin === 'repo' && (
              <>
                {trip.destination || trip.dates ? ' · ' : ''}from <code>trips/{trip.slug}.json</code>
              </>
            )}
          </div>
          {trip.prompt &&
            (trip.prompt.length > 160 ? (
              <details className="brief">
                <summary>Original request</summary>
                <blockquote>{trip.prompt}</blockquote>
              </details>
            ) : (
              <blockquote>{trip.prompt}</blockquote>
            ))}
          {trip.notes && <p>{trip.notes}</p>}
          <div className="row small">
            <button className="link" type="button" onClick={() => setEditing({ name: trip.name, destination: trip.destination, dates: trip.dates, prompt: trip.prompt, notes: trip.notes })}>
              Edit trip details
            </button>
            <button className="link danger" type="button" onClick={remove}>
              Delete trip
            </button>
          </div>
        </section>
      )}

      <RecList
        recs={recs}
        empty={
          <p className="muted">
            No recommendations yet. <Link to={`/ask?trip=${tripId}`}>Ask Claude</Link> or{' '}
            <Link to={`/recommendations/new?trip=${tripId}`}>add one</Link>.
          </p>
        }
      />
    </div>
  );
}
