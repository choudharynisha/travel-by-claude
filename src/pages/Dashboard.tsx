import { Link } from 'react-router-dom';
import RecCard from '../components/RecCard';
import { STATUSES, STATUS_LABELS } from '../db/types';
import { useScoredRecommendations, useTrips } from '../hooks';

export default function Dashboard() {
  const { recs, profile } = useScoredRecommendations();
  const trips = useTrips();
  if (!recs || !profile || !trips) return null;

  const profileEmpty = !profile.updatedAt;
  const counts = Object.fromEntries(STATUSES.map((s) => [s, recs.filter((r) => r.status === s).length]));
  const topPicks = recs
    .filter((r) => r.status === 'idea' || r.status === 'want')
    .sort((a, b) => b.match.score - a.match.score)
    .slice(0, 4);
  const upcoming = recs.filter((r) => r.status === 'planned').slice(0, 4);

  return (
    <div className="stack">
      <section className="hero">
        <h1>{profile.name ? `Hi ${profile.name} 👋` : 'Your travel wishlist, tuned to you'}</h1>
        <p className="muted">
          Collect places and experiences, rate them once you've been, and every new idea gets scored
          against your interests and history.
        </p>
        <div className="row">
          <Link className="btn primary" to="/ask">
            Get ideas from Claude
          </Link>
          <Link className="btn" to="/recommendations/new">
            Add one yourself
          </Link>
        </div>
      </section>

      {profileEmpty && (
        <section className="card callout">
          <strong>Start with your preferences.</strong> Tell the app what you love and what to avoid,
          and match scores and Claude prompts become personal. <Link to="/profile">Set up preferences →</Link>
        </section>
      )}

      <section className="stats">
        {STATUSES.map((s) => (
          <Link key={s} to={`/recommendations?status=${s}`} className="stat card">
            <span className="stat-num">{counts[s]}</span>
            <span className="muted small">{STATUS_LABELS[s]}</span>
          </Link>
        ))}
      </section>

      <section>
        <div className="row between">
          <h2>Your trips</h2>
          <Link to="/trips">All trips →</Link>
        </div>
        {trips.length ? (
          <div className="grid">
            {trips.slice(0, 3).map((t) => (
              <Link key={t.id} to={`/trips/${t.id}`} className="card trip-card">
                <h3>{t.name}</h3>
                <div className="muted small">{[t.destination, t.dates].filter(Boolean).join(' · ')}</div>
                <div className="small">{recs.filter((r) => r.tripId === t.id).length} ideas</div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="muted">
            No trips yet. <Link to="/ask">Describe one to Claude</Link> to start its own list.
          </p>
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2>Planned</h2>
          <div className="grid">
            {upcoming.map((r) => (
              <RecCard key={r.id} rec={r} compact />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>Best matches for you</h2>
        {topPicks.length ? (
          <div className="grid">
            {topPicks.map((r) => (
              <RecCard key={r.id} rec={r} compact />
            ))}
          </div>
        ) : (
          <p className="muted">
            Nothing here yet. <Link to="/ask">Ask Claude for ideas</Link> or{' '}
            <Link to="/recommendations/new">add your own</Link>.
          </p>
        )}
      </section>
    </div>
  );
}
