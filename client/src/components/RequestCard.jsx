import { Link } from 'react-router-dom';
import { DONE_TEXT, formatDate, formatPrice } from '../constants';

// Props:
//   request  - the request (with item, requester and owner populated)
//   mode     - "received" (I own the item) or "sent" (I asked for it)
//   busy     - disables the buttons while an action is running
//   onRespond(id, status) - owner accepts or rejects
//   onCancel(id)          - requester withdraws a pending request
export default function RequestCard({ request, mode, busy, onRespond, onCancel }) {
  const { item } = request;
  const person = mode === 'received' ? request.requester : request.owner;
  const accepted = request.status === 'accepted';

  return (
    <article className="request-card">
      <div className="request-head">
        <div>
          <h3>
            {item ? <Link to={`/items/${item._id}`}>{item.title}</Link> : 'Listing removed'}
          </h3>
          {item && (
            <p className="card-meta">
              <span>{formatPrice(item)}</span>
              <span>{item.category}</span>
              {item.status === 'completed' && !accepted && <span>{DONE_TEXT[item.listingType]} to someone else</span>}
            </p>
          )}
        </div>
        <span className={`status-pill ${request.status}`}>{request.status}</span>
      </div>

      <p className="request-from">
        {mode === 'received' ? 'From' : 'To'} <strong>{person?.name || 'Unknown user'}</strong>
        {person?.department ? `, ${person.department}` : ''} on {formatDate(request.createdAt)}
      </p>

      {request.offer && (
        <p className="request-line"><span>Offering</span> {request.offer}</p>
      )}
      {request.message && (
        <p className="request-line"><span>Message</span> {request.message}</p>
      )}

      {accepted && person && (
        <div className="contact-box">
          <strong>Contact {person.name.split(' ')[0]} to arrange the handover</strong>
          <p>
            Email: <a href={`mailto:${person.email}`}>{person.email}</a>
            {person.phone && <> &nbsp; Phone: <a href={`tel:${person.phone}`}>{person.phone}</a></>}
          </p>
          {item?.listingType === 'sell' && <p className="muted small">Payment is made in person when you meet.</p>}
        </div>
      )}

      {request.status === 'pending' && mode === 'received' && (
        <div className="card-actions">
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => onRespond(request._id, 'accepted')}>
            Accept
          </button>
          <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => onRespond(request._id, 'rejected')}>
            Decline
          </button>
        </div>
      )}
      {request.status === 'pending' && mode === 'sent' && (
        <div className="card-actions">
          <button type="button" className="btn btn-danger-quiet btn-sm" disabled={busy} onClick={() => onCancel(request._id)}>
            Cancel request
          </button>
        </div>
      )}
    </article>
  );
}
