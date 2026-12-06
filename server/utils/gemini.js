// Minimal Gemini client (REST, no SDK). Works with the free tier.
const AppError = require('./AppError');

const isConfigured = () => Boolean(process.env.GEMINI_API_KEY);

// parts: [{ text } | { inlineData: { mimeType, data } }].  Returns parsed JSON when json = true.
async function generate({ system, parts, json = true, temperature = 0.3 }) {
  if (!isConfigured()) throw new AppError('AI features are not set up on this server', 503);

  const model = process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts }],
    generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}) },
  };

  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(25000),
    });
  } catch (err) {
    throw new AppError('The AI service did not respond. Try again in a moment.', 504);
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    console.error(`Gemini error ${res.status}:`, detail.slice(0, 300));
    if (res.status === 429) throw new AppError('The free AI quota is busy right now. Try again in a minute.', 429);
    if (res.status === 404) throw new AppError(`AI model "${model}" is not available. Check GEMINI_MODEL in server/.env.`, 502);
    if (res.status === 400 || res.status === 403) throw new AppError('The AI key is invalid or not allowed. Check GEMINI_API_KEY in server/.env.', 502);
    throw new AppError('The AI service returned an error. Try again.', 502);
  }

  const data = await res.json();
  const text = (data.candidates?.[0]?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!text) throw new AppError('The AI did not return an answer. Try again.', 502);
  if (!json) return text;

  try {
    return JSON.parse(text.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim());
  } catch (err) {
    throw new AppError('The AI answer could not be read. Try again.', 502);
  }
}

module.exports = { generate, isConfigured };
