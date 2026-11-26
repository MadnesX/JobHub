import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../useTheme.js';

const MENU = {
  company: [['/company', '🗂️', 'Ofertele mele'], ['/company/stats', '📊', 'Statistici'], ['/company/profile', '🏢', 'Profil companie']],
  candidate: [['/candidate', '📄', 'Candidaturile mele'], ['/candidate/profile', '👤', 'Profilul meu']],
  admin: [['/admin', '✅', 'Companii']],
};

const Item = ({ to, icon, label }) => (
  <NavLink to={to} end><span aria-hidden="true">{icon}</span> {label}</NavLink>
);

/** Avatarul utilizatorului, cu meniu derulant pentru ieșire. */
function UserMenu({ user, logout }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="user-menu" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
      <button type="button" className="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="avatar" aria-hidden="true">{user.name[0]}</span> {user.name} ▾
      </button>
      {open && (
        <div className="dropdown">
          <small className="muted">{user.email}</small>
          <button type="button" className="secondary" onClick={logout}>Ieșire din cont</button>
        </div>
      )}
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [theme, toggleTheme] = useTheme();
  return (
    <>
      <a href="#content" className="skip">Sari la conținut</a>
      <header>
        <Link to="/" className="brand">💼 JobHub</Link>
        <nav aria-label="Meniu principal">
          <Item to="/" icon="🏠" label="Oferte" />
          {user ? (
            <>
              {MENU[user.role].map(([to, icon, label]) => <Item key={to} to={to} icon={icon} label={label} />)}
              <UserMenu key={user.id} user={user} logout={logout} />
            </>
          ) : (
            <>
              <Item to="/login" icon="🔑" label="Autentificare" />
              <Item to="/register" icon="✨" label="Cont nou" />
            </>
          )}
          <button
            type="button"
            className="ghost"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Activează tema luminoasă' : 'Activează tema întunecată'}
          >
            {theme === 'dark' ? '☀️' : '🌙'}
          </button>
        </nav>
      </header>
      <main id="content"><Outlet /></main>
    </>
  );
}
