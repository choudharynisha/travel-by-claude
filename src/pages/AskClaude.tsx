import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ScoreBadge from '../components/ScoreBadge';
import { addRecommendations } from '../db/db';
import type { RecommendationDraft } from '../db/types';
import { useProfile, useRecommendations } from '../hooks';
import { learnTaste, matchScore } from '../lib/match';
import { buildPrompt, parseClaudeReply } from '../lib/prompt';

export default function AskClaude() {
  const profile = useProfile();
  const recs = useRecommendations();
  const [request, setRequest] = useState('');
  const [count, setCount] = useState(6);
  const [copied, setCopied] = useState(false);
  const [reply, setReply] = useState('');
  const [error, setError] = useState('');
  const [parsed, setParsed] = useState<RecommendationDraft[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [imported, setImported] = useState(0);

  const prompt = useMemo(
    () => (profile && recs ? buildPrompt(profile, recs, request, count) : ''),
    [profile, recs, request, count],
  );
  const taste = useMemo(() => learnTaste(recs ?? []), [recs]);

  if (!profile || !recs) return null;

  const copy = async () => {
    await navigator.clipboard.writeText(prompt);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const parse = () => {
    setImported(0);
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
    const chosen = parsed.filter((_, i) => selected.has(i));
    await addRecommendations(chosen);
    setImported(chosen.length);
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

      <section className="card stack">
        <h2>1. What are you after?</h2>
        <textarea
          rows={3}
          value={request}
          onChange={(e) => setRequest(e.target.value)}
          placeholder="e.g. A 5-day trip in late spring within a short flight of home, mostly outdoors"
        />
        <label className="row">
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
          {imported > 0 && (
            <span className="ok">
              Saved {imported} to <Link to="/recommendations">your list</Link> ✓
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
