import { Link } from 'react-router-dom';
import { MODE_TEXT, calendarUrl, formatDate, formatDateTime, formatPrice } from '../constants';
import ItemImage from './ItemImage';
import Avatar from './Avatar';
import Stars from './Stars';
import Icon from './Icons';

const STEPS = ['Requested', 'Accepted', 'Handed over'];

// Three-step tracker: Requested, Accepted, Handed over
function Progress({ request }) {
  const done = [true, request.status === 'accepted', Boolean(request.handoverDone)];
  const current = done.indexOf(false);
  return (
    <ol className="steps" aria-label="Request progress">
      {STEPS.map((label, i) => {
        const state = done[i] ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li key={label} className={state}>
            <span className="step-dot" aria-hidden="true">{done[i] ? <Icon name="check" size={12} /> : i + 1}</span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}

// Props:
//   request, mode ("received" = I own the item, "sent" = I asked for it), busy
//   onAccept(request) onDecline(request) onEditMeetup(request) onHandover(id) onReview(request) onCancel(id)
export default function RequestCard({
  request, mode, busy, onAccept, onDecline, onEditMeetup, onHandover, onReview, onCancel,
}) {
  const { item, meetup } = request;
  const person = mode === 'received' ? request.requester : request.owner;
  const accepted = request.status === 'accepted';
  const rejected = request.status === 'rejected';
  const firstName = person?.name ? person.name.split(' ')[0] : 'them';

  return (
    <article className="request-card">
      <div className="request-top">
        <div className="request-thumb">{item && <ItemImage item={item} />}</div>
        <div className="request-main">
          <div className="request-head">
            <h3>{item ? <Link to={`/items/${item._id}`}>{item.title}</Link> : 'Listing removed'}</h3>
            <span className={`status-pill ${request.status}`}>{request.status}</span>
          </div>
          {item && (
            <p className="card-meta">
              <span>{formatPrice(item)}</span>
              <span>{item.category}</span>
              <span>{MODE_TEXT[request.mode]}</span>
            </p>
          )}
          <p className="request-from">
            <Avatar name={person?.name || '?'} size={24} />
            <span>
              {mode === 'received' ? 'From' : 'To'} <strong>{person?.name || 'Unknown user'}</strong>
              {person?.department ? `, ${person.department}` : ''}
            </span>
            {person && <Stars value={person.ratingAvg} count={person.ratingCount} size={12} />}
            <span className="muted small">{formatDate(request.createdAt)}</span>
          </p>
        </div>
      </div>

      {!rejected && <Progress request={request} />}

      {request.offer && <p className="request-line"><span>Offering</span> {request.offer}</p>}
      {request.message && <p className="request-line"><span>Message</span> {request.message}</p>}
      {rejected && request.ownerReply && (
        <p className="request-line"><span>Reply</span> {request.ownerReply}</p>
      )}

      {accepted && meetup?.place && (
        <div className="meetup-box">
          <h4>Handover plan</h4>
          <ul>
            <li><Icon name="pin" size={16} /> {meetup.place}</li>
            <li><Icon name="clock" size={16} /> {formatDateTime(meetup.dateTime)}</li>
            {meetup.note && <li className="meetup-note">“{meetup.note}”</li>}
          </ul>
          {!request.handoverDone && item && (
            <a
              className="link-action"
              href={calendarUrl({ title: item.title, place: meetup.place, dateTime: meetup.dateTime, note: meetup.note })}
              target="_blank" rel="noreferrer"
            >
              <Icon name="calendar" size={15} /> Add to Google Calendar
            </a>
          )}
        </div>
      )}

      {accepted && person && (
        <div className="contact-box">
          <strong>Contact {firstName}</strong>
          <p>
            Email: <a href={`mailto:${person.email}`}>{person.email}</a>
            {person.phone && <> &nbsp; Phone: <a href={`tel:${person.phone}`}>{person.phone}</a></>}
          </p>
          {request.mode === 'buy' && item && <p className="muted small">Payment is made in person when you meet.</p>}
        </div>
      )}

      <div className="card-actions">
        {request.status === 'pending' && mode === 'received' && (
          <>
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => onAccept(request)}>Accept</button>
            <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => onDecline(request)}>Decline</button>
          </>
        )}
        {request.status === 'pending' && mode === 'sent' && (
          <button type="button" className="btn btn-danger-quiet btn-sm" disabled={busy} onClick={() => onCancel(request._id)}>Cancel request</button>
        )}
        {accepted && !request.handoverDone && (
          <>
            {mode === 'received' && (
              <button type="button" className="btn btn-quiet btn-sm" disabled={busy} onClick={() => onEditMeetup(request)}>Change meetup</button>
            )}
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => onHandover(request._id)}>
              Mark handover done
            </button>
          </>
        )}
        {accepted && request.handoverDone && !request.reviewed && (
          <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => onReview(request)}>
            <Icon name="star" size={14} /> Rate {firstName}
          </button>
        )}
        {accepted && request.handoverDone && request.reviewed && (
          <span className="muted small"><Icon name="check" size={14} /> You rated {firstName}</span>
        )}
      </div>
    </article>
  );
}
