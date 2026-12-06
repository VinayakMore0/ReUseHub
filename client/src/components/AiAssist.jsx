import { useState } from 'react';
import api, { getErrorMessage } from '../api/client';
import { useToast } from '../context/ToastContext';
import useAiEnabled from '../hooks/useAiEnabled';
import Icon from './Icons';

// Drafts listing details from a photo and/or a few typed words using Gemini.
// Props: imageFile (File or null), hint (text typed so far), onResult(data)
export default function AiAssist({ imageFile, hint, onResult }) {
  const enabled = useAiEnabled();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  if (!enabled) return null;
  const canRun = Boolean(imageFile || hint.trim());

  const run = async () => {
    const body = new FormData();
    if (imageFile) body.append('image', imageFile);
    if (hint.trim()) body.append('hint', hint.trim());

    setBusy(true);
    try {
      const { data } = await api.post('/ai/listing-assist', body);
      onResult(data);
      toast.success('Details filled in. Please check them before publishing.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ai-panel">
      <div>
        <strong><Icon name="sparkle" size={16} /> Fill this in with AI</strong>
        <p>Choose a photo below, or type a title, and Gemini drafts the details and a fair price. You can edit everything.</p>
      </div>
      <button type="button" className="btn btn-ai" onClick={run} disabled={busy || !canRun}>
        {busy ? 'Thinking…' : 'Suggest details'}
      </button>
    </div>
  );
}
