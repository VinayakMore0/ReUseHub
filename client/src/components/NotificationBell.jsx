import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { timeAgo } from '../constants';
import Icon from './Icons';

export default function NotificationBell() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const wrapRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ notifications: [], unreadCount: 0 });

  const load = useCallback(() => {
    api.get('/notifications').then(({ data }) => setState(data)).catch(() => {});
  }, []);

  // Refresh on every page change and once a minute
  useEffect(() => { load(); }, [load, pathname]);
  useEffect(() => {
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => setOpen(false), [pathname]);

  // Close when clicking elsewhere or pressing Escape
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => { if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openNotification = (n) => {
    setOpen(false);
    if (!n.read) {
      api.put(`/notifications/${n._id}/read`).catch(() => {});
      setState((s) => ({
        notifications: s.notifications.map((x) => (x._id === n._id ? { ...x, read: true } : x)),
        unreadCount: Math.max(0, s.unreadCount - 1),
      }));
    }
    if (n.link) navigate(n.link);
  };

  const markAll = async () => {
    await api.put('/notifications/read-all').catch(() => {});
    setState((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })), unreadCount: 0 }));
  };

  return (
    <div className="notif" ref={wrapRef}>
      <button
        type="button"
        className="icon-btn"
        aria-label={state.unreadCount ? `Notifications, ${state.unreadCount} unread` : 'Notifications'}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <Icon name="bell" size={19} />
        {state.unreadCount > 0 && <span className="dot-badge">{state.unreadCount > 9 ? '9+' : state.unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-panel" role="region" aria-label="Notifications">
          <div className="notif-head">
            <strong>Notifications</strong>
            {state.unreadCount > 0 && (
              <button type="button" className="link-btn" onClick={markAll}>Mark all as read</button>
            )}
          </div>
          {state.notifications.length === 0 ? (
            <p className="notif-empty">Nothing yet. Requests and meetup updates will show up here.</p>
          ) : (
            <ul className="notif-list">
              {state.notifications.map((n) => (
                <li key={n._id}>
                  <button type="button" className={`notif-item${n.read ? '' : ' unread'}`} onClick={() => openNotification(n)}>
                    <span>{n.message}</span>
                    <small>{timeAgo(n.createdAt)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
