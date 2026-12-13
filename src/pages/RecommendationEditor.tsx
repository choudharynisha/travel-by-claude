import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ScoreBadge from '../components/ScoreBadge';
import StarRating from '../components/StarRating';
import TagInput from '../components/TagInput';
import { addRecommendation, db, deleteRecommendation, updateRecommendation } from '../db/db';
import {
  BUDGETS,
  KINDS,
  KIND_LABELS,
  mapsLink,
  NO_TRIP,
  STATUSES,
  STATUS_LABELS,
  emptyDraft,
  type Budget,
  type Kind,
  type RecommendationDraft,
  type Status,
} from '../db/types';
import { useProfile, useRecommendations, useTrips } from '../hooks';
import { learnTaste, matchScore } from '../lib/match';

export default function RecommendationEditor() {
  const { id } = useParams();
  const editingId = id ? Number(id) : undefined;
  const navigate = useNavigate();
  const profile = useProfile();
  const recs = useRecommendations();
  const trips = useTrips();
  const [params] = useSearchParams();
  const [draft, setDraft] = useState<RecommendationDraft>(() => ({
    ...emptyDraft(),
    tripId: Number(params.get('trip')) || NO_TRIP,
  }));
  const [loaded, setLoaded] = useState(!editingId);

  useEffect(() => {
    if (!editingId) return;
    db.recommendations.get(editingId).then((r) => {
      if (!r) return navigate('/recommendations', { replace: true });
      const { id: _id, createdAt: _c, updatedAt: _u, ...rest } = r;
      setDraft({ ...emptyDraft(), ...rest });
      setLoaded(true);
    });
  }, [editingId, navigate]);

  const suggestions = useMemo(() => {
    const s = new Set<string>(profile?.interests ?? []);
    for (const r of recs ?? []) r.tags.forEach((t) => s.add(t));
    return [...s];
  }, [profile, recs]);

  const preview = useMemo(
    () => (profile && recs ? matchScore(draft, profile, learnTaste(recs)) : null),
    [draft, profile, recs],
  );

  const set = <K extends keyof RecommendationDraft>(key: K, value: RecommendationDraft[K]) =>
    setDraft((d) => ({ ...d, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (editingId) await updateRecommendation(editingId, draft);
    else await addRecommendation(draft);
    navigate(draft.tripId ? `/trips/${draft.tripId}` : '/recommendations');
  };

  if (!loaded) return null;

  return (
    <form className="stack form" onSubmit={submit}>
      <div className="row between">
        <h1>{editingId ? 'Edit recommendation' : 'New recommendation'}</h1>
        {preview && <ScoreBadge match={preview} />}
      </div>

      <div className="card stack">
        <label>
          Trip
          <select value={draft.tripId} onChange={(e) => set('tripId', Number(e.target.value))}>
            <option value={NO_TRIP}>No trip (general wishlist)</option>
            {trips?.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Title
          <input required value={draft.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Hike the Cinque Terre coastal trail" />
        </label>
        <div className="cols">
          <label>
            Kind
            <select value={draft.kind} onChange={(e) => set('kind', e.target.value as Kind)}>
              {KINDS.map((k) => (
                <option key={k} value={k}>
                  {KIND_LABELS[k]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Neighborhood
            <input value={draft.neighborhood} onChange={(e) => set('neighborhood', e.target.value)} placeholder="e.g. North Park" />
          </label>
          <label>
            City / region
            <input value={draft.location} onChange={(e) => set('location', e.target.value)} />
          </label>
          <label>
            Country
            <input value={draft.country} onChange={(e) => set('country', e.target.value)} />
          </label>
        </div>
        <label>
          Address
          <input value={draft.address} onChange={(e) => set('address', e.target.value)} placeholder="Street address" />
        </label>
        <div className="cols">
          <label>
            Opening hours
            <input value={draft.hours} onChange={(e) => set('hours', e.target.value)} placeholder="e.g. Daily 7am–3pm" />
          </label>
          <label>
            Estimated cost
            <input value={draft.cost} onChange={(e) => set('cost', e.target.value)} placeholder="e.g. $15–25 per person" />
          </label>
        </div>
        <label>
          Google Maps link <span className="muted small">(optional — built from the address if blank)</span>
          <input type="url" value={draft.mapsUrl} onChange={(e) => set('mapsUrl', e.target.value)} placeholder={mapsLink({ ...draft, mapsUrl: '' }) || 'https://maps.app.goo.gl/…'} />
        </label>
        <label className="row">
          <input type="checkbox" checked={draft.hiddenGem} onChange={(e) => set('hiddenGem', e.target.checked)} />
          💎 Hidden gem
        </label>
        <label>
          Description
          <textarea rows={3} value={draft.description} onChange={(e) => set('description', e.target.value)} />
        </label>
        <label>
          Why I recommend it
          <textarea rows={2} value={draft.whyForMe} onChange={(e) => set('whyForMe', e.target.value)} />
        </label>
        <label htmlFor="tags">Tags</label>
        <TagInput id="tags" value={draft.tags} onChange={(tags) => set('tags', tags)} suggestions={suggestions} placeholder="hiking, coast, food…" />
        <div className="cols">
          <label>
            Best time to go
            <input value={draft.bestTime} onChange={(e) => set('bestTime', e.target.value)} placeholder="e.g. May–September" />
          </label>
          <label>
            Budget
            <select value={draft.budget} onChange={(e) => set('budget', e.target.value as Budget | '')}>
              <option value="">—</option>
              {BUDGETS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label>
            Website
            <input type="url" value={draft.link} onChange={(e) => set('link', e.target.value)} placeholder="https://" />
          </label>
        </div>
      </div>

      <div className="card stack">
        <div className="cols">
          <label>
            Status
            <select value={draft.status} onChange={(e) => set('status', e.target.value as Status)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </label>
          <div className="field">
            <span>My rating</span>
            <StarRating value={draft.rating} onChange={(r) => set('rating', r)} />
          </div>
        </div>
        <label>
          Notes
          <textarea rows={3} value={draft.notes} onChange={(e) => set('notes', e.target.value)} placeholder="Who recommended it, booking tips, what you thought…" />
        </label>
      </div>

      {preview && (preview.reasons.length > 0 || preview.warnings.length > 0) && (
        <div className="muted small">
          {preview.reasons.map((r) => (
            <div key={r}>✓ {r}</div>
          ))}
          {preview.warnings.map((w) => (
            <div key={w} className="warn">
              ⚠ {w}
            </div>
          ))}
        </div>
      )}

      <div className="row">
        <button className="btn primary" type="submit">
          Save
        </button>
        <button className="btn" type="button" onClick={() => navigate(-1)}>
          Cancel
        </button>
        <span className="spacer" />
        {editingId && (
          <button
            className="btn danger"
            type="button"
            onClick={async () => {
              if (!confirm(`Delete "${draft.title}"?`)) return;
              await deleteRecommendation(editingId);
              navigate(-1);
            }}
          >
            Delete
          </button>
        )}
      </div>
    </form>
  );
}
