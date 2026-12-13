import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createTrip } from '../db/db';
import { useRecommendations, useTrips } from '../hooks';

export default function Trips() {
  const trips = useTrips();
  const recs = useRecommendations();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [destination, setDestination] = useState('');
  const [dates, setDates] = useState('');

  if (!trips || !recs) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const id = await createTrip({ name, destination, dates });
    navigate(`/trips/${id}`);
  };

  return (
    <div className="stack">
      <h1>Trips</h1>
      <p className="muted">
        Each trip is its own database of recommendations. Trips come from the repo's{' '}
        <code>trips/</code> folder (ask Claude Code to plan one), from <Link to="/ask">Ask Claude</Link>, or
        from the form below.
      </p>

      {trips.length ? (
        <div className="grid">
          {trips.map((t) => {
            const items = recs.filter((r) => r.tripId === t.id);
            const planned = items.filter((r) => r.status === 'planned').length;
            const visited = items.filter((r) => r.status === 'visited').length;
            return (
              <Link key={t.id} to={`/trips/${t.id}`} className="card trip-card">
                <h3>{t.name}</h3>
                <div className="muted small">
                  {[t.destination, t.dates].filter(Boolean).join(' · ') || 'No destination or dates yet'}
                </div>
                {t.prompt && <p className="small trip-prompt">“{t.prompt}”</p>}
                <div className="small">
                  {items.length} idea{items.length === 1 ? '' : 's'}
                  {planned > 0 && ` · ${planned} planned`}
                  {visited > 0 && ` · ${visited} done`}
                </div>
              </Link>
            );
          })}
        </div>
      ) : (
        <p className="muted">No trips yet.</p>
      )}

      <form className="card stack form" onSubmit={submit}>
        <h2>New trip</h2>
        <div className="cols">
          <label>
            Name
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Japan in spring" required />
          </label>
          <label>
            Destination
            <input value={destination} onChange={(e) => setDestination(e.target.value)} />
          </label>
          <label>
            Dates
            <input value={dates} onChange={(e) => setDates(e.target.value)} placeholder="e.g. April 2027, 10 days" />
          </label>
        </div>
        <div>
          <button className="btn primary" type="submit">
            Create trip
          </button>
        </div>
      </form>
    </div>
  );
}
