import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { REPORT_REASONS, TYPE_TEXT, formatDate, formatPrice } from '../constants';
import ConfirmDialog from '../components/ConfirmDialog';
import ErrorNotice from '../components/ErrorNotice';
import Spinner from '../components/Spinner';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users' },
  { id: 'items', label: 'Listings' },
  { id: 'reports', label: 'Reports' },
];
const ENDPOINTS = { overview: '/admin/stats', users: '/admin/users', items: '/admin/items', reports: '/admin/reports' };
const REASON_LABEL = Object.fromEntries(REPORT_REASONS.map((r) => [r.value, r.label]));

export default function AdminDashboard() {
  const toast = useToast();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [items, setItems] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [target, setTarget] = useState(null); // { kind: 'user' | 'item', data }
  const [working, setWorking] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    api
      .get(ENDPOINTS[tab])
      .then(({ data }) => {
        if (tab === 'overview') setStats(data);
        if (tab === 'users') setUsers(data.users);
        if (tab === 'items') setItems(data.items);
        if (tab === 'reports') setReports(data.reports);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRemove = async () => {
    setWorking(true);
    try {
      if (target.kind === 'user') {
        await api.delete(`/admin/users/${target.data._id}`);
        setUsers((list) => list.filter((u) => u._id !== target.data._id));
        toast.success('User and their data removed');
      } else {
        await api.delete(`/items/${target.data._id}`);
        setItems((list) => list.filter((i) => i._id !== target.data._id));
        setReports((list) => list.filter((r) => r.item?._id !== target.data._id)); // their reports go with the listing
        toast.success('Listing removed. The owner was notified.');
      }
      setTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setWorking(false);
    }
  };

  const closeReport = async (report, status) => {
    try {
      await api.put(`/admin/reports/${report._id}`, { status });
      setReports((list) => list.map((r) => (r._id === report._id ? { ...r, status } : r)));
      toast.success(status === 'resolved' ? 'Report marked as resolved' : 'Report dismissed');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <>
      <div className="page-head">
        <h1>Admin</h1>
      </div>

      <div className="tabs" role="tablist" aria-label="Admin sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {loading && <Spinner label="Loading" />}
      {error && <ErrorNotice message={error} onRetry={load} />}

      {!loading && !error && tab === 'overview' && stats && (
        <>
          <div className="stats">
            <div className="stat"><strong>{stats.totalUsers}</strong><span>Students and admins</span></div>
            <div className="stat"><strong>{stats.availableItems}</strong><span>Items available</span></div>
            <div className="stat"><strong>{stats.completedItems}</strong><span>Items passed on</span></div>
            <div className="stat"><strong>{stats.pendingRequests}</strong><span>Requests waiting</span></div>
            <div className="stat"><strong>{stats.totalRequests}</strong><span>Requests in total</span></div>
            <div className="stat alert"><strong>{stats.openReports}</strong><span>Open reports</span></div>
          </div>
          <h2 className="section-title">Listings by type</h2>
          <ul className="type-split">
            <li className="donate"><strong>{stats.byType.donate}</strong> donations</li>
            <li className="exchange"><strong>{stats.byType.exchange}</strong> exchanges</li>
            <li className="sell"><strong>{stats.byType.sell}</strong> for sale</li>
            <li className="both"><strong>{stats.byType.both}</strong> sell or exchange</li>
          </ul>
        </>
      )}

      {!loading && !error && tab === 'users' && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Department</th><th>Listings</th><th>Rating</th><th>Joined</th><th><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>{u.name}{u.role === 'admin' && <span className="role-tag">admin</span>}</td>
                  <td>{u.email}</td>
                  <td>{u.department || '-'}</td>
                  <td>{u.itemCount}</td>
                  <td>{u.ratingCount ? `${Number(u.ratingAvg).toFixed(1)} (${u.ratingCount})` : '-'}</td>
                  <td>{formatDate(u.createdAt)}</td>
                  <td className="cell-actions">
                    {u.role !== 'admin' && (
                      <button type="button" className="btn btn-danger-quiet btn-sm" onClick={() => setTarget({ kind: 'user', data: u })}>
                        Remove
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && tab === 'items' && (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr><th>Title</th><th>Type</th><th>Price</th><th>Owner</th><th>Status</th><th>Listed</th><th><span className="visually-hidden">Actions</span></th></tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i._id}>
                  <td><Link to={`/items/${i._id}`}>{i.title}</Link></td>
                  <td>{TYPE_TEXT[i.listingType]}</td>
                  <td>{formatPrice(i)}</td>
                  <td>{i.owner?.name || 'Unknown'}</td>
                  <td><span className={`status-pill ${i.status}`}>{i.status}</span></td>
                  <td>{formatDate(i.createdAt)}</td>
                  <td className="cell-actions">
                    <button type="button" className="btn btn-danger-quiet btn-sm" onClick={() => setTarget({ kind: 'item', data: i })}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && !error && tab === 'reports' && (
        reports.length === 0 ? (
          <p className="muted">No reports. Students can report a listing from its details page.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr><th>Listing</th><th>Reason</th><th>Reported by</th><th>Date</th><th>Status</th><th><span className="visually-hidden">Actions</span></th></tr>
              </thead>
              <tbody>
                {reports.map((r) => (
                  <tr key={r._id}>
                    <td>
                      {r.item ? <Link to={`/items/${r.item._id}`}>{r.item.title}</Link> : 'Listing removed'}
                      {r.details && <div className="muted small">{r.details}</div>}
                    </td>
                    <td>{REASON_LABEL[r.reason] || r.reason}</td>
                    <td>{r.reporter?.name || 'Unknown'}</td>
                    <td>{formatDate(r.createdAt)}</td>
                    <td><span className={`status-pill ${r.status === 'open' ? 'pending' : r.status === 'resolved' ? 'accepted' : 'completed'}`}>{r.status}</span></td>
                    <td className="cell-actions">
                      {r.status === 'open' && (
                        <>
                          {r.item && (
                            <button type="button" className="btn btn-danger-quiet btn-sm" onClick={() => setTarget({ kind: 'item', data: r.item })}>
                              Remove listing
                            </button>
                          )}{' '}
                          <button type="button" className="btn btn-quiet btn-sm" onClick={() => closeReport(r, 'dismissed')}>Dismiss</button>{' '}
                          <button type="button" className="btn btn-quiet btn-sm" onClick={() => closeReport(r, 'resolved')}>Resolved</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {target && (
        <ConfirmDialog
          title={target.kind === 'user' ? `Remove ${target.data.name}?` : `Remove “${target.data.title}”?`}
          message={
            target.kind === 'user'
              ? 'Their account, all of their listings, requests and reviews will be deleted. This can’t be undone.'
              : 'The listing, its photo and any requests for it will be deleted, and the owner will be notified. This can’t be undone.'
          }
          confirmLabel="Remove"
          busy={working}
          onConfirm={handleRemove}
          onCancel={() => setTarget(null)}
        />
      )}
    </>
  );
}
