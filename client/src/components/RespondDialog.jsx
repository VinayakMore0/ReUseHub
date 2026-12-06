import { useEffect, useState } from 'react';
import { CAMPUS_SPOTS, toLocalInputValue } from '../constants';
import Field from './Field';

const tomorrowAt5pm = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(17, 0, 0, 0);
  return toLocalInputValue(d);
};

// mode "accept": owner accepts and sets the meetup. "edit": owner changes the meetup. "decline": optional reply.
// Props: mode, request, busy, onSubmit(payload), onCancel
export default function RespondDialog({ mode, request, busy, onSubmit, onCancel }) {
  const existing = request.meetup || {};
  const [place, setPlace] = useState(existing.place || '');
  const [when, setWhen] = useState(existing.dateTime ? toLocalInputValue(existing.dateTime) : tomorrowAt5pm());
  const [note, setNote] = useState(existing.note || '');
  const [reply, setReply] = useState('');
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'decline') {
      onSubmit({ reply: reply.trim() });
      return;
    }
    const next = {};
    if (place.trim().length < 2) next.place = 'Enter a meeting point';
    if (!when) next.when = 'Choose a date and time';
    else if (new Date(when).getTime() < Date.now() - 60 * 1000) next.when = 'Choose a time in the future';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    onSubmit({ place: place.trim(), dateTime: new Date(when).toISOString(), note: note.trim() });
  };

  const titles = {
    accept: 'Accept and plan the handover',
    edit: 'Change the meetup',
    decline: 'Decline this request',
  };

  return (
    <div className="overlay" onClick={onCancel}>
      <form
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="respond-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <h2 id="respond-title">{titles[mode]}</h2>
        <p className="muted">
          {mode === 'accept' && `Accepting marks “${request.item?.title}” as taken and declines everyone else. ${request.requester?.name} will see where and when to meet.`}
          {mode === 'edit' && `${request.requester?.name} will get a notification with the new details.`}
          {mode === 'decline' && `${request.requester?.name} will be told the request was declined.`}
        </p>

        {mode === 'decline' ? (
          <Field label="Message to them" htmlFor="reply" optional>
            <textarea id="reply" rows={3} maxLength={300} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="For example: Sorry, I promised it to a friend." />
          </Field>
        ) : (
          <>
            <Field label="Meeting point" htmlFor="place" error={errors.place}>
              <input
                id="place" type="text" maxLength={100} value={place}
                onChange={(e) => { setPlace(e.target.value); setErrors({ ...errors, place: undefined }); }}
                aria-invalid={Boolean(errors.place)} aria-describedby={errors.place ? 'place-error' : undefined}
                placeholder="Where on campus?"
              />
              <div className="spot-chips">
                {CAMPUS_SPOTS.map((spot) => (
                  <button key={spot} type="button" className="chip chip-sm" onClick={() => { setPlace(spot); setErrors({ ...errors, place: undefined }); }}>
                    {spot}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Date and time" htmlFor="when" error={errors.when}>
              <input
                id="when" type="datetime-local" value={when} min={toLocalInputValue(new Date())}
                onChange={(e) => { setWhen(e.target.value); setErrors({ ...errors, when: undefined }); }}
                aria-invalid={Boolean(errors.when)} aria-describedby={errors.when ? 'when-error' : undefined}
              />
            </Field>
            <Field label="Note" htmlFor="note" optional hint="For example: look for a blue backpack, or call when you arrive.">
              <textarea id="note" rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
            </Field>
          </>
        )}

        <div className="dialog-actions">
          <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel</button>
          <button type="submit" className={`btn ${mode === 'decline' ? 'btn-danger' : 'btn-primary'}`} disabled={busy}>
            {busy ? 'Saving…' : mode === 'accept' ? 'Accept request' : mode === 'edit' ? 'Save meetup' : 'Decline request'}
          </button>
        </div>
      </form>
    </div>
  );
}
