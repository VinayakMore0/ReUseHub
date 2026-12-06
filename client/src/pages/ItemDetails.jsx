import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DONE_TEXT, TYPE_TEXT, formatDate } from '../constants';
import ItemImage from '../components/ItemImage';
import PriceTag from '../components/PriceTag';
import RequestForm from '../components/RequestForm';
import ConfirmDialog from '../components/ConfirmDialog';
import ReportDialog from '../components/ReportDialog';
import SaveButton from '../components/SaveButton';
import Avatar from '../components/Avatar';
import Stars from '../components/Stars';
import Icon from '../components/Icons';
import Spinner from '../components/Spinner';
import ErrorNotice from '../components/ErrorNotice';

export default function ItemDetails() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [myRequest, setMyRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // "silent" reloads (after sending a request) keep the page visible instead of showing the spinner
  const load = useCallback((silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    api
      .get(`/items/${id}`)
      .then(({ data }) => {
        setItem(data.item);
        setMyRequest(data.myRequest);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  // Reload when the id changes or when the user logs in or out (myRequest depends on it)
  useEffect(() => {
    load();
  }, [load, user?._id]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/items/${id}`);
      toast.success('Listing deleted');
      navigate(isAdmin && item.owner._id !== user._id ? '/admin' : '/my-listings', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
      setConfirmOpen(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied');
    } catch (err) {
      toast.error('Could not copy the link');
    }
  };

  if (loading) return <Spinner label="Loading item" />;
  if (error) return <ErrorNotice message={error} onRetry={() => load()} />;

  const isOwner = user && item.owner._id === user._id;
  const done = item.status === 'completed';

  const renderAction = () => {
    if (isOwner) {
      return (
        <div className="request-box">
          <h2>This is your listing</h2>
          <div className="actions">
            {!done && <Link to={`/items/${item._id}/edit`} className="btn btn-primary">Edit listing</Link>}
            <Link to="/requests" className="btn btn-quiet">View requests</Link>
            <button type="button" className="btn btn-danger-quiet" onClick={() => setConfirmOpen(true)}>Delete</button>
          </div>
        </div>
      );
    }
    if (myRequest?.status === 'accepted') {
      return (
        <div className="notice notice-success">
          <span>Your request was accepted. The meeting point, time and contact details are on your Requests page.</span>
          <Link to="/requests" className="btn btn-quiet btn-sm">Open requests</Link>
        </div>
      );
    }
    if (done) {
      return <div className="notice">This item has already been {DONE_TEXT[item.listingType].toLowerCase()}.</div>;
    }
    if (!user) {
      return (
        <div className="request-box">
          <h2>Interested?</h2>
          <p className="muted">Log in to send the owner a request.</p>
          <Link to="/login" state={{ from: `/items/${item._id}` }} className="btn btn-primary">Log in to request</Link>
        </div>
      );
    }
    if (myRequest?.status === 'pending') {
      return (
        <div className="notice">
          <span>Request sent on {formatDate(myRequest.createdAt)}. You will see the owner’s answer on your Requests page.</span>
          <Link to="/requests" className="btn btn-quiet btn-sm">Open requests</Link>
        </div>
      );
    }
    return (
      <>
        {myRequest?.status === 'rejected' && (
          <div className="notice notice-error">Your earlier request was declined. You can send a new one.</div>
        )}
        <RequestForm item={item} onSent={() => load(true)} />
      </>
    );
  };

  return (
    <article className="detail">
      <p className="crumb"><Link to="/">← All items</Link></p>

      <div className="detail-grid">
        <div className="detail-media">
          <ItemImage item={item} />
          <PriceTag item={item} />
        </div>

        <div className="detail-info">
          <div className="detail-badges">
            <span className={`type-badge ${item.listingType}`}>{TYPE_TEXT[item.listingType]}</span>
            {done && <span className="status-pill completed">{DONE_TEXT[item.listingType]}</span>}
          </div>
          <h1>{item.title}</h1>
          {item.author && <p className="card-author">by {item.author}</p>}

          <Link to={`/users/${item.owner._id}`} className="owner-card">
            <Avatar name={item.owner.name} size={42} />
            <span className="owner-text">
              <strong>{item.owner.name}</strong>
              <small>{item.owner.department || 'Student'}</small>
            </span>
            <Stars value={item.owner.ratingAvg} count={item.owner.ratingCount} />
          </Link>

          <dl className="facts">
            <div><dt>Category</dt><dd>{item.category}</dd></div>
            <div><dt>Condition</dt><dd>{item.condition}</dd></div>
            {item.exchangeFor && (
              <div><dt>{item.listingType === 'both' ? 'Open to swap for' : 'Wants in exchange'}</dt><dd>{item.exchangeFor}</dd></div>
            )}
            {item.pickupLocation && <div><dt>Pickup spot</dt><dd>{item.pickupLocation}</dd></div>}
            <div><dt>Listed on</dt><dd>{formatDate(item.createdAt)}</dd></div>
            <div><dt>Views</dt><dd><Icon name="eye" size={14} /> {item.views}</dd></div>
          </dl>

          <h2 className="section-title">About this item</h2>
          <p className="description">{item.description}</p>

          <div className="utility-row">
            {!done && <SaveButton itemId={item._id} variant="full" />}
            <button type="button" className="text-btn" onClick={copyLink}><Icon name="link" size={15} /> Copy link</button>
            {user && !isOwner && (
              <button type="button" className="text-btn" onClick={() => setReportOpen(true)}><Icon name="flag" size={15} /> Report</button>
            )}
            {isAdmin && !isOwner && (
              <button type="button" className="text-btn danger" onClick={() => setConfirmOpen(true)}>Remove listing (admin)</button>
            )}
          </div>

          {renderAction()}
        </div>
      </div>

      {confirmOpen && (
        <ConfirmDialog
          title="Delete this listing?"
          message="The listing, its photo and any requests for it will be removed. This can’t be undone."
          busy={deleting}
          onConfirm={handleDelete}
          onCancel={() => setConfirmOpen(false)}
        />
      )}
      {reportOpen && <ReportDialog item={item} onClose={() => setReportOpen(false)} />}
    </article>
  );
}
