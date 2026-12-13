import { useEffect, useState, type FormEvent } from 'react';
import TagInput from '../components/TagInput';
import { saveProfile } from '../db/db';
import { BUDGETS, PACES, type Budget, type Pace, type Profile } from '../db/types';
import { useProfile } from '../hooks';

const INTEREST_IDEAS = [
  'hiking', 'beaches', 'street food', 'fine dining', 'museums', 'architecture', 'history',
  'wildlife', 'photography', 'nightlife', 'live music', 'wine', 'coffee', 'markets',
  'diving', 'skiing', 'art', 'hot springs', 'national parks', 'local festivals',
];
const STYLE_IDEAS = ['slow travel', 'road trips', 'solo', 'with friends', 'family', 'off the beaten path', 'city breaks', 'train travel', 'camping', 'boutique hotels'];
const CLIMATE_IDEAS = ['tropical', 'mediterranean', 'alpine', 'desert', 'cool & crisp', 'snowy'];
const AVOID_IDEAS = ['crowds', 'long flights', 'tourist traps', 'extreme heat', 'nightlife', 'cruise ships'];

export default function ProfilePage() {
  const stored = useProfile();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (stored && !profile) setProfile(stored);
  }, [stored, profile]);

  if (!profile) return null;

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setSaved(false);
    setProfile((p) => (p ? { ...p, [key]: value } : p));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    await saveProfile(profile);
    setSaved(true);
  };

  return (
    <form className="stack form" onSubmit={submit}>
      <h1>Preferences</h1>
      <p className="muted">
        These drive match scores and the prompts sent to Claude. Ratings you give places you've
        visited also teach the app what you like.
      </p>

      <div className="card stack">
        <div className="cols">
          <label>
            Name
            <input value={profile.name} onChange={(e) => set('name', e.target.value)} />
          </label>
          <label>
            Home base
            <input value={profile.homeBase} onChange={(e) => set('homeBase', e.target.value)} placeholder="City you travel from" />
          </label>
        </div>

        <label htmlFor="interests">Interests</label>
        <TagInput id="interests" value={profile.interests} onChange={(v) => set('interests', v)} suggestions={INTEREST_IDEAS} placeholder="Type and press Enter" />

        <label htmlFor="styles">Travel styles</label>
        <TagInput id="styles" value={profile.travelStyles} onChange={(v) => set('travelStyles', v)} suggestions={STYLE_IDEAS} />

        <label htmlFor="climates">Favourite climates</label>
        <TagInput id="climates" value={profile.climates} onChange={(v) => set('climates', v)} suggestions={CLIMATE_IDEAS} />

        <label htmlFor="avoid">Avoid</label>
        <TagInput id="avoid" value={profile.avoid} onChange={(v) => set('avoid', v)} suggestions={AVOID_IDEAS} />
      </div>

      <div className="card stack">
        <div className="cols">
          <label>
            Budget
            <select value={profile.budget} onChange={(e) => set('budget', e.target.value as Budget)}>
              {BUDGETS.map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label>
            Pace
            <select value={profile.pace} onChange={(e) => set('pace', e.target.value as Pace)}>
              {PACES.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
        </div>
        <div className="cols">
          <label>
            Dietary needs
            <input value={profile.dietary} onChange={(e) => set('dietary', e.target.value)} placeholder="e.g. vegetarian" />
          </label>
          <label>
            Accessibility needs
            <input value={profile.accessibility} onChange={(e) => set('accessibility', e.target.value)} />
          </label>
        </div>
        <label>
          Anything else Claude should know
          <textarea rows={3} value={profile.notes} onChange={(e) => set('notes', e.target.value)} placeholder="e.g. I prefer trips under 10 days; I'm learning Spanish" />
        </label>
      </div>

      <div className="row">
        <button className="btn primary" type="submit">
          Save preferences
        </button>
        {saved && <span className="ok">Saved ✓</span>}
      </div>
    </form>
  );
}
