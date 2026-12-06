import { useState } from 'react';
import api, { getErrorMessage, getFieldErrors } from '../api/client';
import { useToast } from '../context/ToastContext';
import useAiEnabled from '../hooks/useAiEnabled';
import { REQUEST_VERB } from '../constants';
import Field from './Field';
import Icon from './Icons';

const MODE_FOR_TYPE = { donate: 'receive', sell: 'buy', exchange: 'exchange' };

// Props: item (the listing being requested) and onSent (called after a successful request)
export default function RequestForm({ item, onSent }) {
  const toast = useToast();
  const aiEnabled = useAiEnabled();
  const isBoth = item.listingType === 'both';
  const [mode, setMode] = useState(isBoth ? 'buy' : MODE_FOR_TYPE[item.listingType]);
  const [message, setMessage] = useState('');
  const [offer, setOffer] = useState('');
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (mode === 'exchange' && !offer.trim()) {
      setErrors({ offer: 'Describe what you can offer in exchange' });
      return;
    }

    setSubmitting(true);
    setErrors({});
    try {
      await api.post('/requests', { itemId: item._id, mode, message, offer });
      toast.success('Request sent. The owner will review it.');
      onSent();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setErrors(getFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  const writeWithAi = async () => {
    setAiBusy(true);
    try {
      const { data } = await api.post('/ai/request-message', { itemId: item._id, mode });
      setMessage(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <form className="request-box" onSubmit={handleSubmit} noValidate>
      <h2>{REQUEST_VERB[mode]}</h2>

      {isBoth && (
        <div className="mode-switch" role="radiogroup" aria-label="How would you like to get it?">
          <button type="button" role="radio" aria-checked={mode === 'buy'} onClick={() => setMode('buy')}>
            Buy for ₹{Number(item.price).toLocaleString('en-IN')}
          </button>
          <button type="button" role="radio" aria-checked={mode === 'exchange'} onClick={() => setMode('exchange')}>
            Offer a swap
          </button>
        </div>
      )}

      {mode === 'exchange' && (
        <Field
          label="What can you offer?" htmlFor="offer" error={errors.offer}
          hint={item.exchangeFor ? `The owner is looking for: ${item.exchangeFor}` : undefined}
        >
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
          placeholder={mode === 'buy' ? 'When and where can you meet? Payment is made in person.' : 'Say a little about why you would like it.'}
        />
      </Field>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Sending…' : REQUEST_VERB[mode]}
        </button>
        {aiEnabled && (
          <button type="button" className="btn btn-ai" onClick={writeWithAi} disabled={aiBusy}>
            <Icon name="sparkle" size={15} /> {aiBusy ? 'Writing…' : 'Write it for me'}
          </button>
        )}
      </div>
    </form>
  );
}
