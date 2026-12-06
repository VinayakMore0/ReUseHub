import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import RequestCard from '../components/RequestCard';
import EmptyState from '../components/EmptyState';
import ErrorNotice from '../components/ErrorNotice';
import Spinner from '../components/Spinner';

export default function Requests() {
  const toast = useToast();
  const [tab, setTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    return Promise.all([api.get('/requests/received'), api.get('/requests/sent')])
      .then(([r, s]) => {
        setReceived(r.data.requests);
        setSent(s.data.requests);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRespond = async (id, status) => {
    setBusy(true);
    try {
      await api.put(`/requests/${id}/respond`, { status });
      toast.success(status === 'accepted' ? 'Request accepted. Contact details are now shared.' : 'Request declined');
      await load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleCancel = async (id) => {
    setBusy(true);
    try {
      await api.delete(`/requests/${id}`);
      toast.success('Request cancelled');
      await load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const pendingReceived = received.filter((r) => r.status === 'pending').length;
  const list = tab === 'received' ? received : sent;

  return (
    <>
      <div className="page-head">
        <h1>Requests</h1>
      </div>

      <div className="tabs" role="tablist" aria-label="Request type">
        <button type="button" role="tab" aria-selected={tab === 'received'} onClick={() => setTab('received')}>
          Received{pendingReceived > 0 && <span className="badge">{pendingReceived}</span>}
        </button>
        <button type="button" role="tab" aria-selected={tab === 'sent'} onClick={() => setTab('sent')}>
          Sent
        </button>
      </div>

      {loading && <Spinner label="Loading requests" />}
      {error && <ErrorNotice message={error} onRetry={() => load()} />}

      {!loading && !error && list.length === 0 && (
        tab === 'received' ? (
          <EmptyState title="No requests yet" text="When someone asks for one of your items, it will show up here." />
        ) : (
          <EmptyState
            title="You haven't requested anything"
            text="Find something you need and send the owner a request."
            action={<Link to="/" className="btn btn-primary">Browse items</Link>}
          />
        )
      )}

      {!loading && !error && list.length > 0 && (
        <div className="request-list">
          {list.map((request) => (
            <RequestCard
              key={request._id}
              request={request}
              mode={tab}
              busy={busy}
              onRespond={handleRespond}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </>
  );
}
