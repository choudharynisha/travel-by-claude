import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { syncTripFiles } from './db/db';
import { tripFiles } from './tripFiles';
import './styles.css';

// Pull in any trip files from the repo; the UI updates live once they land.
syncTripFiles(tripFiles).catch((e) => console.error('Could not load trip files', e));

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
);
