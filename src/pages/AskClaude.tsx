import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ScoreBadge from '../components/ScoreBadge';
import { addRecommendations, createTrip } from '../db/db';
import { NO_TRIP, type RecommendationDraft, type Trip } from '../db/types';
import { useProfile, useRecommendations, useTrips } from '../hooks';
import { learnTaste, matchScore } from '../lib/match';
import { buildPrompt, parseClaudeReply } from '../lib/prompt';

export default function AskClaude() {
  const profile = useProfile();
  const recs = useRecommendations();
  const trips = useTrips();
  const [params] = useSearchParams();
  /** 'new' = start a new trip from this request; a number = an existing trip id (0 = no trip). */
  const [target, setTarget] = useState<'new' | number>(() =>
    params.get('trip') ? Number(params.get('trip')) : 'new',
  );
  const [tripName, setTripName] = useState('');
  const [request, setRequest] = useState('');
  const [count, setCount] = useState(6);
  const [copied, setCopied] = useState(false);
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [parsed, setParsed] = useState<RecommendationDraft[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [imported, setImported] = useState<{ count: number; tripId: number } | null>(null);

  const trip: Trip | undefined = useMemo(() => {
    if (target === 'new') {
      // A placeholder so the prompt is framed as a trip with nothing on it yet.
      return { id: -1, name: tripName.trim() || 'New trip', prompt: request } as Trip;
    }
    return trips?.find((t) => t.id === target);
  }, [target, tripName, request, trips]);

  const prompt = useMemo(
    () => (profile && recs ? buildPrompt(profile, recs, request, count, trip) : ''),
    [profile, recs, request, count, trip],
  );
  const taste = useMemo(() => learnTaste(recs ?? []), [recs]);

  if (!profile || !recs) return null;

  const copy = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const parse = () => {
    setImported(null);
    try {
      const drafts = parseClaudeReply(reply);
      setParsed(drafts);
      setSelected(new Set(drafts.map((_, i) => i)));
      setError('');
    } catch (e) {
      setParsed([]);
      setError((e as Error).message);
    }
  };

  const save = async () => {
    let tripId = target === 'new' ? NO_TRIP : target;
    if (target === 'new') {
      const name = tripName.trim() || request.trim().split(/[.\n]/)[0].slice(0, 60) || 'New trip';
      tripId = await createTrip({ name, prompt: request.trim() });
      setTarget(tripId);
    }
    const chosen = parsed.filter((_, i) => selected.has(i)).map((d) => ({ ...d, tripId }));
    await addRecommendations(chosen);
    setImported({ count: chosen.length, tripId });
    setParsed([]);
    setReply('');
  };

  const toggle = (i: number) =>
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <div className="stack">
      <h1>Ask Claude</h1>
      <p className="muted">
        Build a prompt from your preferences and history, paste it into{' '}
        <a href="https://claude.ai/new" target="_blank" rel="noreferrer">
          Claude
        </a>
        , then paste the reply back here to save the ideas you like.
      </p>

      <section className="card stack form">
        <h2>1. What are you after?</h2>
        <div className="cols">
          <label>
            Save ideas to
            <select
              value={target}
              onChange={(e) => setTarget(e.target.value === 'new' ? 'new' : Number(e.target.value))}
            >
              <option value="new">A new trip</option>
              {trips?.map((t) => (
                <option key={t.id} value={t.id}>
                  Trip: {t.name}
                </option>
              ))}
              <option value={NO_TRIP}>No trip (general wishlist)</option>
            </select>
          </label>
          {target === 'new' && (
            <label>
              Trip name
              <input value={tripName} onChange={(e) => setTripName(e.target.value)} placeholder="e.g. Lisbon long weekend" />
            </label>
          )}
        </div>
        <textarea
          rows={3}
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          placeholder={
            trip && target !== 'new'
              ? `More ideas for ${trip.name}, e.g. "rainy-day options" or "where to eat"`
              : 'e.g. A 5-day trip in late spring within a short flight of home, mostly outdoors'
          }
        />
        <label className="row" style={{ fontWeight: 400 }}>
          Number of ideas
          <input type="number" min={1} max={20} value={count} onChange={(e) => setCount(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} style={{ width: '5rem' }} />
        </label>
        {!profile.updatedAt && (
          <p className="warn small">
            Your preferences are empty, so the ideas won't be very personal. <Link to="/profile">Fill them in</Link>.
          </p>
        )}
        <details>
          <summary>Preview prompt</summary>
          <pre className="prompt">{prompt}</pre>
        </details>
        <div className="row">
          <button className="btn primary" type="button" onClick={copy}>
            {copied ? 'Copied ✓' : 'Copy prompt'}
          </button>
          <a className="btn" href="https://claude.ai/new" target="_blank" rel="noreferrer">
            Open Claude ↗
          </a>
        </div>
      </section>

      <section className="card stack">
        <h2>2. Paste Claude's reply</h2>
        <textarea rows={8} value={reply} onChange={(e) => setReply(e.target.value)} placeholder='[{"title": "...", ...}]' className="mono" />
        <div className="row">
          <button className="btn primary" type="button" onClick={parse} disabled={!reply.trim()}>
            Read reply
          </button>
          {error && <span className="warn">{error}</span>}
          {imported && (
            <span className="ok">
              Saved {imported.count} to{' '}
              {imported.tripId ? (
                <Link to={`/trips/${imported.tripId}`}>{trips?.find((t) => t.id === imported.tripId)?.name ?? 'the trip'}</Link>
              ) : (
                <Link to="/recommendations?trip=0">your wishlist</Link>
              )}{' '}
              ✓
            </span>
          )}
        </div>
      </section>

      {parsed.length > 0 && (
        <section className="stack">
          <div className="row between">
            <h2>3. Choose what to keep</h2>
            <button className="btn primary" type="button" onClick={save} disabled={!selected.size}>
              Save {selected.size} to my list
            </button>
          </div>
          <div className="list">
            {parsed.map((d, i) => (
              <label key={i} className={`card pick ${selected.has(i) ? 'picked' : ''}`}>
                <input type="checkbox" checked={selected.has(i)} onChange={() => toggle(i)} />
                <div className="grow">
                  <div className="rec-head">
                    <div>
                      <h3>{d.title}</h3>
                      <div className="muted small">
                        {d.kind} · {[d.location, d.country].filter(Boolean).join(', ')}
                        {d.bestTime && <> · best {d.bestTime}</>}
                        {d.budget && <> · {d.budget}</>}
                      </div>
                    </div>
                    <ScoreBadge match={matchScore(d, profile, taste)} />
                  </div>
                  <p>{d.description}</p>
                  {d.whyForMe && (
                    <p className="why">
                      <strong>Why you:</strong> {d.whyForMe}
                    </p>
                  )}
                  <div className="tags">
                    {d.tags.map((t) => (
                      <span key={t} className="chip">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </label>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
