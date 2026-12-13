import { Link } from 'react-router-dom';
import RecList from '../components/RecList';
import { useScoredRecommendations, useTrips } from '../hooks';

export default function Recommendations() {
  const { recs } = useScoredRecommendations();
  const trips = useTrips();
  if (!recs || !trips) return null;

  return (
    <div className="stack">
      <div className="row between">
        <h1>Everything</h1>
        <Link className="btn primary" to="/recommendations/new">
          + Add
        </Link>
      </div>
      <p className="muted">All recommendations across every trip and your general wishlist.</p>
      <RecList recs={recs} trips={trips} />
    </div>
  );
}
