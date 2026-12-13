import { useRef, useState } from 'react';
import { clearAll, exportBackup, importBackup } from '../db/db';
import { useRecommendations } from '../hooks';

export default function DataPage() {
  const recs = useRecommendations();
  const fileRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const download = async () => {
    const backup = await exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `travel-by-claude-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const upload = async (file: File) => {
    try {
      if (mode === 'replace' && !confirm('Replace everything currently saved with this backup?')) return;
      const result = await importBackup(JSON.parse(await file.text()), mode);
      setMessage({
        ok: true,
        text: `Imported ${result.trips} trips, ${result.recommendations} recommendations${result.profile ? ' and your preferences' : ''}.`,
      });
    } catch (e) {
      setMessage({ ok: false, text: (e as Error).message });
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  return (
    <div className="stack">
      <h1>Backup & restore</h1>
      <p className="muted">
        Everything is stored in this browser ({recs?.length ?? 0} recommendations). Clearing site data
        deletes it, so download a backup now and then, or to move to another device.
      </p>

      <section className="card stack">
        <h2>Export</h2>
        <div>
          <button className="btn primary" type="button" onClick={download}>
            Download backup (.json)
          </button>
        </div>
      </section>

      <section className="card stack">
        <h2>Import</h2>
        <div className="row">
          <label className="row">
            <input type="radio" checked={mode === 'merge'} onChange={() => setMode('merge')} /> Add to what's here
          </label>
          <label className="row">
            <input type="radio" checked={mode === 'replace'} onChange={() => setMode('replace')} /> Replace everything
          </label>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        {message && <p className={message.ok ? 'ok' : 'warn'}>{message.text}</p>}
      </section>

      <section className="card stack">
        <h2>Danger zone</h2>
        <div>
          <button
            className="btn danger"
            type="button"
            onClick={async () => {
              if (confirm('Delete your preferences, trips and every recommendation? This cannot be undone. Trips from the repo will be loaded again next time.')) {
                await clearAll();
                setMessage({ ok: true, text: 'All data deleted.' });
              }
            }}
          >
            Delete all data
          </button>
        </div>
      </section>
    </div>
  );
}
