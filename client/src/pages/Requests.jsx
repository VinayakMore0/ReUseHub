import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import RequestCard from '../components/RequestCard';
import RespondDialog from '../components/RespondDialog';
import ReviewDialog from '../components/ReviewDialog';
import EmptyState from '../components/EmptyState';
import ErrorNotice from '../components/ErrorNotice';
import Spinner from '../components/Spinner';

const SUCCESS = {
  accept: 'Request accepted. The meetup details were sent to them.',
  decline: 'Request declined',
  edit: 'Meetup updated',
  review: 'Thanks for your review',
};

export default function Requests() {
  const toast = useToast();
  const [tab, setTab] = useState('received');
  const [received, setReceived] = useState([]);
  const [sent, setSent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState(null); // { kind: 'accept' | 'decline' | 'edit' | 'review', request }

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

  // Runs an API call, then refreshes the lists
  const perform = async (action, successMessage) => {
    setBusy(true);
    try {
      await action();
      toast.success(successMessage);
      setDialog(null);
      await load(true);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const submitDialog = (payload) => {
    const { kind, request } = dialog;
    const actions = {
      accept: () => api.put(`/requests/${request._id}/respond`, { status: 'accepted', meetup: payload }),
      decline: () => api.put(`/requests/${request._id}/respond`, { status: 'rejected', reply: payload.reply }),
      edit: () => api.put(`/requests/${request._id}/meetup`, payload),
      review: () => api.post('/reviews', { requestId: request._id, ...payload }),
    };
    perform(actions[kind], SUCCESS[kind]);
  };

  const handleHandover = (id) => perform(() => api.put(`/requests/${id}/handover`), 'Handover marked as done. You can now rate each other.');
  const handleCancel = (id) => perform(() => api.delete(`/requests/${id}`), 'Request cancelled');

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
            title="You haven’t requested anything"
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
              onAccept={(r) => setDialog({ kind: 'accept', request: r })}
              onDecline={(r) => setDialog({ kind: 'decline', request: r })}
              onEditMeetup={(r) => setDialog({ kind: 'edit', request: r })}
              onReview={(r) => setDialog({ kind: 'review', request: r })}
              onHandover={handleHandover}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}

      {dialog && dialog.kind !== 'review' && (
        <RespondDialog
          mode={dialog.kind}
          request={dialog.request}
          busy={busy}
          onSubmit={submitDialog}
          onCancel={() => setDialog(null)}
        />
      )}
      {dialog && dialog.kind === 'review' && (
        <ReviewDialog
          personName={(tab === 'received' ? dialog.request.requester : dialog.request.owner)?.name || 'them'}
          busy={busy}
          onSubmit={submitDialog}
          onCancel={() => setDialog(null)}
        />
      )}
    </>
  );
}
