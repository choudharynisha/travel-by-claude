import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Recommendations from './pages/Recommendations';
import RecommendationEditor from './pages/RecommendationEditor';
import ProfilePage from './pages/ProfilePage';
import AskClaude from './pages/AskClaude';
import DataPage from './pages/DataPage';
import Trips from './pages/Trips';
import TripDetail from './pages/TripDetail';

const links = [
  { to: '/', label: 'Home', end: true },
  { to: '/trips', label: 'Trips' },
  { to: '/recommendations', label: 'Everything' },
  { to: '/ask', label: 'Ask Claude' },
  { to: '/profile', label: 'Preferences' },
  { to: '/data', label: 'Backup' },
];

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <span aria-hidden>🧭</span> Travel by Claude
        </NavLink>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              {l.label}
            </NavLink>
          ))}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/recommendations" element={<Recommendations />} />
          <Route path="/recommendations/new" element={<RecommendationEditor />} />
          <Route path="/recommendations/:id" element={<RecommendationEditor />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/trips/:id" element={<TripDetail />} />
          <Route path="/ask" element={<AskClaude />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/data" element={<DataPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <footer className="footer">
        Your data lives in this browser's IndexedDB. Use <NavLink to="/data">Backup</NavLink> to save
        or move it.
      </footer>
    </div>
  );
}
