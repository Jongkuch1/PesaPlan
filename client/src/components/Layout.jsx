import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#15803d" /><path d="M10 23V9h7a5 5 0 0 1 0 10h-7" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
      PesaPlan
    </span>
  );
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => setOpen(false), [location.pathname]);

  const onLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <>
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to={user ? '/app' : '/'} aria-label="PesaPlan home"><Logo /></Link>
          {user && (
            <>
              <button className="menu-btn" aria-expanded={open} aria-controls="main-nav" onClick={() => setOpen(!open)}>
                <span className="sr-only">Menu</span>
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                  {open ? <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /> : <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
                </svg>
              </button>
              <nav id="main-nav" className={`nav ${open ? 'open' : ''}`}>
                <NavLink to="/app" end>Dashboard</NavLink>
                <NavLink to="/app/transactions">Transactions</NavLink>
                <NavLink to="/app/budgets">Budgets</NavLink>
                <NavLink to="/app/settings">Settings</NavLink>
                <button className="link-btn" onClick={onLogout}>Log out</button>
              </nav>
            </>
          )}
          {user === null && (
            <nav className="nav-public">
              <Link to="/login">Log in</Link>
              <Link className="btn btn-sm" to="/register">Sign up</Link>
            </nav>
          )}
        </div>
      </header>
      {user?.isGuest && (
        <div className="guest-bar">
          <div className="container">
            You’re using a demo account with sample data. It is deleted after 24 hours.{' '}
            <button className="link-btn" onClick={onLogout}>Leave demo and create your own account</button>
          </div>
        </div>
      )}
      <main className="container main">{children}</main>
      <footer className="footer">
        <div className="container">
          PesaPlan · Built by Jongkuch · <a href="https://github.com/Jongkuch1/PesaPlan" target="_blank" rel="noreferrer">Source on GitHub</a>
        </div>
      </footer>
    </>
  );
}
