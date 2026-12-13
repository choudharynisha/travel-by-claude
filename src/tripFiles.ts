import type { TripFile } from './db/db';

/**
 * Every trips/<slug>.json in the repo is bundled into the site at build time
 * and synced into the browser database on load (see syncTripFiles).
 */
const modules = import.meta.glob<TripFile>('/trips/*.json', { eager: true, import: 'default' });

export const tripFiles: Record<string, TripFile> = Object.fromEntries(
  Object.entries(modules).map(([path, file]) => [path.replace(/^.*\/|\.json$/g, ''), file]),
);
