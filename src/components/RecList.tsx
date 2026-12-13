import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { KINDS, KIND_ICONS, KIND_LABELS, NO_TRIP, STATUSES, STATUS_LABELS, type Trip } from '../db/types';
import type { Scored } from '../hooks';
import RecCard from './RecCard';

type Sort = 'match' | 'updated' | 'rating' | 'title';
type View = 'areas' | 'list';

interface Props {
  recs: Scored[];
  /** Pass trips to show a trip filter and trip labels on each card. */
  trips?: Trip[];
  empty?: React.ReactNode;
}

const NO_AREA = 'Other';
const areaOf = (r: Scored) => r.neighborhood || NO_AREA;

/** Search, filters and sorting for a set of recommendations. Filters live in the URL. */
export default function RecList({ recs, trips, empty }: Props) {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('match');

  const status = params.get('status') ?? '';
  const kind = params.get('kind') ?? '';
  const tag = params.get('tag') ?? '';
  const trip = params.get('trip') ?? '';
  const area = params.get('area') ?? '';
  const gem = params.get('gem') === '1';
  const hasAreas = recs.some((r) => r.neighborhood);
  const view: View = (params.get('view') as View) || (hasAreas ? 'areas' : 'list');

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

  /** Neighbourhoods grouped by their wider location (e.g. "San Diego" → La Jolla, North Park…). */
  const areaGroups = useMemo(() => {
    const groups = new Map<string, Set<string>>();
    for (const r of recs) {
      if (!r.neighborhood) continue;
      const g = r.location || 'Neighborhoods';
      if (!groups.has(g)) groups.set(g, new Set());
      groups.get(g)!.add(r.neighborhood);
    }
    return [...groups].sort((a, b) => a[0].localeCompare(b[0])).map(([g, set]) => [g, [...set].sort()] as const);
  }, [recs]);

  const kindsPresent = useMemo(() => KINDS.filter((k) => recs.some((r) => r.kind === k)), [recs]);
  const gemCount = recs.filter((r) => r.hiddenGem).length;

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = recs.filter(
      (r) =>
        (!status || r.status === status) &&
        (!kind || r.kind === kind) &&
        (!tag || r.tags.includes(tag)) &&
        (!trip || r.tripId === Number(trip)) &&
        (!area || r.neighborhood === area) &&
        (!gem || r.hiddenGem) &&
        (!q ||
          [r.title, r.neighborhood, r.address, r.location, r.country, r.description, r.whyForMe, r.notes, ...r.tags]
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
  }, [recs, query, status, kind, tag, trip, area, gem, sort]);

  /** For the "by neighborhood" view: sections in the same order as the area picker. */
  const sections = useMemo(() => {
    const order = areaGroups.flatMap(([, names]) => names);
    const byArea = new Map<string, Scored[]>();
    for (const r of visible) {
      const a = areaOf(r);
      if (!byArea.has(a)) byArea.set(a, []);
      byArea.get(a)!.push(r);
    }
    const rank = (a: string) => (a === NO_AREA ? Infinity : order.indexOf(a));
    return [...byArea].sort((a, b) => rank(a[0]) - rank(b[0]));
  }, [visible, areaGroups]);

  const card = (r: Scored) => <RecCard key={r.id} rec={r} trip={trips ? tripsById.get(r.tripId) : undefined} />;

  return (
    <div className="stack">
      {(kindsPresent.length > 1 || gemCount > 0) && (
        <div className="chip-bar" role="group" aria-label="Category">
          <button type="button" className={`pill ${!kind && !gem ? 'on' : ''}`} onClick={() => setParams(withOut(params, 'kind', 'gem'), { replace: true })}>
            All
          </button>
          {kindsPresent.map((k) => (
            <button key={k} type="button" className={`pill ${kind === k ? 'on' : ''}`} onClick={() => setParam('kind', kind === k ? '' : k)}>
              {KIND_ICONS[k]} {KIND_LABELS[k]}
            </button>
          ))}
          {gemCount > 0 && (
            <button type="button" className={`pill ${gem ? 'on' : ''}`} onClick={() => setParam('gem', gem ? '' : '1')}>
              💎 Hidden gems
            </button>
          )}
        </div>
      )}

      <div className="filters card">
        <input
          type="search"
          placeholder="Search name, neighborhood, notes, tags…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {areaGroups.length > 0 && (
          <select aria-label="Neighborhood" value={area} onChange={(e) => setParam('area', e.target.value)}>
            <option value="">All neighborhoods</option>
            {areaGroups.map(([group, names]) => (
              <optgroup key={group} label={group}>
                {names.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        )}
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
        {hasAreas && (
          <div className="segmented" role="group" aria-label="View">
            <button type="button" className={view === 'areas' ? 'on' : ''} onClick={() => setParam('view', 'areas')}>
              By neighborhood
            </button>
            <button type="button" className={view === 'list' ? 'on' : ''} onClick={() => setParam('view', 'list')}>
              List
            </button>
          </div>
        )}
      </div>

      <p className="muted small">
        {visible.length} of {recs.length} shown
      </p>

      {visible.length === 0 ? (
        (recs.length === 0 && empty) || <p className="muted">No recommendations match these filters.</p>
      ) : view === 'areas' && hasAreas ? (
        sections.map(([name, items]) => (
          <section key={name} className="stack area-section">
            <h2 className="area-title">
              {name} <span className="muted small">{items.length}</span>
            </h2>
            <div className="list">{items.map(card)}</div>
          </section>
        ))
      ) : (
        <div className="list">{visible.map(card)}</div>
      )}
    </div>
  );
}

function withOut(params: URLSearchParams, ...keys: string[]) {
  const next = new URLSearchParams(params);
  keys.forEach((k) => next.delete(k));
  return next;
}
