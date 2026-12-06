const AppError = require('../utils/AppError');

// Tiny in-memory limiter (per logged-in user, otherwise per IP). Protects the free AI quota.
module.exports = ({ windowMs, max, message }) => {
  const hits = new Map();
  setInterval(() => {
    const now = Date.now();
    hits.forEach((times, key) => {
      const recent = times.filter((t) => now - t < windowMs);
      if (recent.length) hits.set(key, recent);
      else hits.delete(key);
    });
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.user ? String(req.user._id) : req.ip;
    const now = Date.now();
    const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (recent.length >= max) {
      return next(new AppError(message || 'Too many requests. Please try again later.', 429));
    }
    recent.push(now);
    hits.set(key, recent);
    next();
  };
};
