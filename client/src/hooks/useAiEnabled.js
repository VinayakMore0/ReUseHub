import { useEffect, useState } from 'react';
import api from '../api/client';

// Asks the server once whether a Gemini key is configured, so AI buttons only show when they work
let cached = null;

export default function useAiEnabled() {
  const [enabled, setEnabled] = useState(cached === true);

  useEffect(() => {
    if (cached !== null) return;
    api
      .get('/ai/status')
      .then(({ data }) => {
        cached = Boolean(data.enabled);
        setEnabled(cached);
      })
      .catch(() => {});
  }, []);

  return enabled;
}
