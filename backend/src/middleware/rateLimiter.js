const HttpError = require('../utils/httpError');

/**
 * Fixed-window, per-IP rate limiter kept in memory.
 * Good for a single instance; use Redis if you scale horizontally.
 */
function rateLimiter({ windowMs = 60_000, max = 60 } = {}) {
  const hits = new Map();

  const sweep = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs);
  sweep.unref();

  return function rateLimit(req, res, next) {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();

    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;

    const secondsToReset = Math.ceil((entry.resetAt - now) / 1000);
    res.set('RateLimit-Limit', String(max));
    res.set('RateLimit-Remaining', String(Math.max(0, max - entry.count)));
    res.set('RateLimit-Reset', String(secondsToReset));

    if (entry.count > max) {
      res.set('Retry-After', String(secondsToReset));
      return next(
        new HttpError(429, `Too many requests. Try again in ${secondsToReset} seconds.`, 'RATE_LIMITED')
      );
    }

    return next();
  };
}

module.exports = rateLimiter;
