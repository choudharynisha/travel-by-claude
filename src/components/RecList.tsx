import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KINDS, NO_TRIP, STATUSES, STATUS_LABELS, type Trip } from '../db/types';
import type { Scored } from '../hooks';
import RecCard from './RecCard';

type Sort = 'match' | 'updated' | 'rating' | 'title';

interface Props {
  recs: Scored[];
  /** Pass trips to show a trip filter and trip labels on each card. */
  trips?: Trip[];
  empty?: React.ReactNode;
}

/** Search, filters and sorting for a set of recommendations. Filters live in the URL. */
export default function RecList({ recs, trips, empty }: Props) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('match');

  const status = params.get('status') ?? '';
  const kind = params.get('kind') ?? '';
  const tag = params.get('tag') ?? '';
  const trip = params.get('trip') ?? '';

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const tripsById = useMemo(() => new Map((trips ?? []).map((t) => [t.id!, t])), [trips]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of recs) for (const t of r.tags) counts.set(t, (counts.get(t) ?? 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]).map(([t]) => t);
  }, [recs]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = recs.filter(
      (r) =>
        (!status || r.status === status) &&
        (!kind || r.kind === kind) &&
        (!tag || r.tags.includes(tag)) &&
        (!trip || r.tripId === Number(trip)) &&
        (!q ||
          [r.title, r.location, r.country, r.description, r.notes, ...r.tags]
            .join(' ')
            .toLowerCase()
            .includes(q)),
    );
    const sorters: Record<Sort, (a: Scored, b: Scored) => number> = {
      match: (a, b) => b.match.score - a.match.score,
      updated: (a, b) => b.updatedAt - a.updatedAt,
      rating: (a, b) => b.rating - a.rating,
      title: (a, b) => a.title.localeCompare(b.title),
    };
    return list.sort(sorters[sort]);
  }, [recs, query, status, kind, tag, trip, sort]);

  return (
    <div className="stack">
      <div className="filters card">
        <input
          type="search"
          placeholder="Search title, place, notes, tags…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {trips && (
          <select aria-label="Trip" value={trip} onChange={(e) => setParam('trip', e.target.value)}>
            <option value="">All trips</option>
            <option value={NO_TRIP}>No trip (wishlist)</option>
            {trips.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        )}
        <select aria-label="Status" value={status} onChange={(e) => setParam('status', e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select aria-label="Kind" value={kind} onChange={(e) => setParam('kind', e.target.value)}>
          <option value="">All kinds</option>
          {KINDS.map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </select>
        <select aria-label="Tag" value={tag} onChange={(e) => setParam('tag', e.target.value)}>
          <option value="">All tags</option>
          {allTags.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
          <option value="match">Best match</option>
          <option value="updated">Recently updated</option>
          <option value="rating">My rating</option>
          <option value="title">A–Z</option>
        </select>
      </div>

      <p className="muted small">
        {visible.length} of {recs.length} shown
      </p>

      {visible.length ? (
        <div className="list">
          {visible.map((r) => (
            <RecCard key={r.id} rec={r} trip={trips ? tripsById.get(r.tripId) : undefined} />
          ))}
        </div>
      ) : (
        (recs.length === 0 && empty) || <p className="muted">No recommendations match these filters.</p>
      )}
    </div>
  );
}
