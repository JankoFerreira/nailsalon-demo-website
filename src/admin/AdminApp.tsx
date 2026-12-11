import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { api, ApiError } from '../booking';
import { DEMO_LOGIN } from '../booking/localApi';
import type { AdminData } from '../booking/types';
import { AdminProvider, useAdmin } from './context';
import { Overview } from './Overview';
import { CalendarPage } from './CalendarPage';
import { BookingsPage } from './BookingsPage';
import { ServicesPage } from './ServicesPage';
import { TeamPage } from './TeamPage';
import { SettingsPage } from './SettingsPage';
import './admin.css';

const routes = [
  { path: '', label: 'Overview', icon: 'M4 13h6V4H4zm10 7h6V11h-6zM4 20h6v-4H4zm10-11h6V4h-6z' },
  { path: 'calendar', label: 'Calendar', icon: 'M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z' },
  { path: 'bookings', label: 'Bookings', icon: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01' },
  { path: 'services', label: 'Services', icon: 'M12 3l2.5 5.5L20 9l-4 4 1 6-5-3-5 3 1-6-4-4 5.5-.5z' },
  { path: 'team', label: 'Team', icon: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM21 19v-1a4 4 0 0 0-3-3.9M15.5 3.1a3.5 3.5 0 0 1 0 6.8' },
  { path: 'settings', label: 'Settings', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z' },
];

const currentPath = () => window.location.hash.replace(/^#\/admin\/?/, '').split('?')[0];

export const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function Login({ onDone }: { onDone: () => void }) {
  const demo = api.mode === 'demo';
  const [email, setEmail] = useState(demo ? DEMO_LOGIN.email : '');
  const [password, setPassword] = useState(demo ? DEMO_LOGIN.password : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.login(email, password);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="adm-login">
      <form onSubmit={submit} className="adm-login-card">
        <a href="#top" className="adm-login-logo">Aurelia</a>
        <p>Studio dashboard</p>
        {demo && (
          <div className="adm-note">
            <strong>Demo login</strong> is filled in for you. Everything you change stays in this browser.
          </div>
        )}
        <label className="adm-field">
          <span>Email</span>
          <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="adm-field">
          <span>Password</span>
          <div className="adm-password">
            <input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
              {show ? 'Hide' : 'Show'}
            </button>
          </div>
        </label>
        {error && <p className="adm-error" role="alert">{error}</p>}
        <button className="adm-btn adm-btn--primary adm-btn--block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <a className="adm-back" href="#top">← Back to website</a>
      </form>
    </div>
  );
}

function Shell({ email, onLogout }: { email: string; onLogout: () => void }) {
  const { data, studioId, setStudioId } = useAdmin();
  const [path, setPath] = useState(currentPath);
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    const onHash = () => {
      setPath(currentPath());
      setMenu(false);
      document.querySelector('.adm-main')?.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const route = routes.find((r) => r.path === path) ?? routes[0];
  const page = {
    '': <Overview />,
    calendar: <CalendarPage />,
    bookings: <BookingsPage />,
    services: <ServicesPage />,
    team: <TeamPage />,
    settings: <SettingsPage />,
  }[route.path];

  return (
    <div className={`adm${menu ? ' adm--menu' : ''}`}>
      <aside className="adm-side">
        <div className="adm-brand">
          <span>A</span>
          <div>
            <strong>Aurelia</strong>
            <small>Studio dashboard</small>
          </div>
        </div>
        <nav aria-label="Dashboard">
          {routes.map((r) => (
            <a key={r.path} href={`#/admin${r.path ? `/${r.path}` : ''}`} className={r.path === route.path ? 'is-active' : ''} aria-current={r.path === route.path ? 'page' : undefined}>
              <Icon d={r.icon} />
              {r.label}
            </a>
          ))}
        </nav>
        <div className="adm-side-foot">
          <a href="#top" target="_blank" rel="noreferrer">View website ↗</a>
          <span title={email}>{email}</span>
          <button type="button" onClick={onLogout}>Sign out</button>
        </div>
      </aside>
      <div className="adm-scrim" onClick={() => setMenu(false)} />

      <div className="adm-main">
        {api.mode === 'demo' && (
          <div className="adm-demo">
            Demo mode — changes are saved in this browser only.
            <button
              type="button"
              onClick={async () => {
                await api.resetDemo?.();
                window.location.reload();
              }}
            >
              Reset demo data
            </button>
          </div>
        )}
        <header className="adm-top">
          <button type="button" className="adm-icon-btn adm-burger" onClick={() => setMenu(true)} aria-label="Open menu">
            <Icon d="M4 7h16M4 12h16M4 17h16" />
          </button>
          <h1>{route.label}</h1>
          <label className="adm-studio">
            <span className="sr-only">Studio</span>
            <select value={studioId} onChange={(e) => setStudioId(e.target.value)}>
              {data.studios.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
        </header>
        <div className="adm-page">{page}</div>
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [state, setState] = useState<{ status: 'loading' } | { status: 'login' } | { status: 'ready'; email: string; data: AdminData }>({ status: 'loading' });

  const load = useCallback(async () => {
    const me = await api.me();
    if (!me) return setState({ status: 'login' });
    try {
      const data = await api.getAdminData();
      setState({ status: 'ready', email: me.email, data });
    } catch {
      setState({ status: 'login' });
    }
  }, []);

  useEffect(() => {
    document.title = 'Dashboard · Aurelia';
    document.documentElement.classList.add('adm-root');
    load();
    return () => {
      document.title = 'Aurelia Beauty House · Lashes, Brows & Nails in Cape Town and Ballito';
      document.documentElement.classList.remove('adm-root');
    };
  }, [load]);

  if (state.status === 'loading') return <div className="adm-boot">Loading dashboard…</div>;
  if (state.status === 'login') return <Login onDone={load} />;
  return (
    <AdminProvider initial={state.data} onAuthLost={() => setState({ status: 'login' })}>
      <Shell
        email={state.email}
        onLogout={async () => {
          await api.logout().catch(() => undefined);
          setState({ status: 'login' });
        }}
      />
    </AdminProvider>
  );
}
