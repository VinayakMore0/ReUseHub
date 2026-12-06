import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import { REPORT_REASONS } from '../constants';
import Field from './Field';

// Props: item (the listing being reported), onClose
export default function ReportDialog({ item, onClose }) {
  const toast = useToast();
  const [reason, setReason] = useState('misleading');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/reports', { itemId: item._id, reason, details: details.trim() });
      toast.success(data.message);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onClose}>
      <form
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-title"
        onClick={(e) => e.stopPropagation()}
        onSubmit={handleSubmit}
      >
        <h2 id="report-title">Report this listing</h2>
        <p className="muted">An admin will look at “{item.title}”. The owner is not told who reported it.</p>

        <Field label="What is wrong?" htmlFor="reason">
          <select id="reason" value={reason} onChange={(e) => setReason(e.target.value)}>
            {REPORT_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </Field>
        <Field label="Details" htmlFor="details" optional>
          <textarea id="details" rows={3} maxLength={300} value={details} onChange={(e) => setDetails(e.target.value)} />
        </Field>

        <div className="dialog-actions">
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn-danger" disabled={busy}>{busy ? 'Sending…' : 'Send report'}</button>
        </div>
      </form>
    </div>
  );
}
