import { useEffect, useState } from 'react';
import Icon from './Icons';
import Field from './Field';

// Props: personName, busy, onSubmit({ rating, comment }), onCancel
export default function ReviewDialog({ personName, busy, onSubmit, onCancel }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!rating) {
      setError('Choose a rating from 1 to 5');
      return;
    }
    onSubmit({ rating, comment: comment.trim() });
  };

  return (
    <div className="overlay" onClick={onCancel}>
      <form
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="review-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
        noValidate
      >
        <h2 id="review-title">How was it with {personName}?</h2>
        <p className="muted">Your rating helps other students know who is easy to trade with.</p>

        <div className="field">
          <span className="label-text" id="rating-label">Rating</span>
          <div className="rating-input" role="radiogroup" aria-labelledby="rating-label">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} out of 5`}
                className={n <= rating ? 'on' : ''}
                onClick={() => { setRating(n); setError(''); }}
              >
                <Icon name="star" fill={n <= rating} size={28} />
              </button>
            ))}
          </div>
          {error && <p className="error-text" role="alert">{error}</p>}
        </div>

        <Field label="Comment" htmlFor="comment" optional>
          <textarea id="comment" rows={3} maxLength={300} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Was the handover smooth and on time?" />
        </Field>

        <div className="dialog-actions">
          <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Submit review'}</button>
        </div>
      </form>
    </div>
  );
}
