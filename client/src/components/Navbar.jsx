import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Icon from './Icons';
import Avatar from './Avatar';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(0);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  // Close the mobile menu after navigating
  useEffect(() => setOpen(false), [pathname]);

  // Number of requests waiting for this user's answer (refreshes on every page change)
  useEffect(() => {
    if (!user) {
      setPending(0);
      return;
    }
    api
      .get('/requests/summary')
      .then(({ data }) => setPending(data.pendingReceived))
      .catch(() => setPending(0));
  }, [user, pathname]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const linkClass = ({ isActive }) => (isActive ? 'active' : undefined);

  return (
    <header className="site-header">
      <div className="container nav">
        <Link to="/" className="brand" aria-label="ReUseHub home">
          <span className="brand-dots" aria-hidden="true">
            <i className="donate" /><i className="exchange" /><i className="sell" />
          </span>
          ReUseHub
        </Link>

        <button
          type="button"
          className="nav-toggle"
          aria-expanded={open}
          aria-controls="nav-menu"
          onClick={() => setOpen(!open)}
        >
          {open ? 'Close' : 'Menu'}
        </button>

        <nav id="nav-menu" className={`nav-menu${open ? ' open' : ''}`} aria-label="Main">
          <NavLink to="/" end className={linkClass}>Browse</NavLink>
          {user && (
            <>
              <NavLink to="/saved" className={linkClass}>Saved</NavLink>
              <NavLink to="/my-listings" className={linkClass}>My listings</NavLink>
              <NavLink to="/requests" className={linkClass}>
                Requests
                {pending > 0 && <span className="badge" aria-label={`${pending} pending`}>{pending}</span>}
              </NavLink>
              {isAdmin && <NavLink to="/admin" className={linkClass}>Admin</NavLink>}
            </>
          )}

          <div className="nav-actions">
            <button
              type="button"
              className="icon-btn"
              onClick={toggle}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={19} />
            </button>
            {user ? (
              <>
                <NotificationBell />
                <Link to="/items/new" className="btn btn-primary btn-sm">List an item</Link>
                <NavLink to="/profile" className="nav-user" aria-label="Your profile">
                  <Avatar name={user.name} size={30} />
                </NavLink>
                <button type="button" className="btn btn-quiet btn-sm" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-quiet btn-sm">Log in</Link>
                <Link to="/register" className="btn btn-primary btn-sm">Sign up</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
