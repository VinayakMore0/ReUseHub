import { useState } from 'react';
import api, { getErrorMessage, getFieldErrors } from '../api/client';
import { useToast } from '../context/ToastContext';
import { REQUEST_VERB } from '../constants';
import Field from './Field';

// Props: item (the listing being requested) and onSent (called after a successful request)
export default function RequestForm({ item, onSent }) {
  const toast = useToast();
  const [message, setMessage] = useState('');
  const [offer, setOffer] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (item.listingType === 'exchange' && !offer.trim()) {
      setErrors({ offer: 'Describe what you can offer in exchange' });
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      await api.post('/requests', { itemId: item._id, message, offer });
      toast.success('Request sent. The owner will review it.');
      onSent();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="request-box" onSubmit={handleSubmit} noValidate>
      <h2>{REQUEST_VERB[item.listingType]}</h2>
      {item.listingType === 'exchange' && (
        <Field label="What can you offer?" htmlFor="offer" error={errors.offer} hint={`The owner is looking for: ${item.exchangeFor}`}>
          <input
            id="offer" type="text" value={offer} maxLength={200}
            onChange={(e) => { setOffer(e.target.value); setErrors({}); }}
            aria-invalid={Boolean(errors.offer)} aria-describedby={errors.offer ? 'offer-error' : undefined}
          />
        </Field>
      )}
      <Field label="Message to the owner" htmlFor="message" error={errors.message} optional>
        <textarea
          id="message" rows={3} value={message} maxLength={500}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={item.listingType === 'sell' ? 'When and where can you meet? Payment is made in person.' : 'Say a little about why you need it.'}
        />
      </Field>
      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? 'Sending…' : REQUEST_VERB[item.listingType]}
      </button>
    </form>
  );
}
