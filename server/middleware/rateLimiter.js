// server/middleware/rateLimiter.js
// Lightweight in-memory rate limiter (no external dependency required)
const requests = new Map();

const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_REQUESTS = 500; // Generous limit for SPA polling + API calls

// Periodically prune expired entries
const cleanupInterval = setInterval(() => {
  const now = Date.now();
  for (const [ip, entry] of requests.entries()) {
    if (now > entry.resetTime) {
      requests.delete(ip);
    }
  }
}, WINDOW_MS);
if (cleanupInterval.unref) cleanupInterval.unref();

const limiter = (req, res, next) => {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';
  const now = Date.now();
  let entry = requests.get(ip);

  if (!entry || now > entry.resetTime) {
    entry = { count: 1, resetTime: now + WINDOW_MS };
    requests.set(ip, entry);
  } else {
    entry.count += 1;
  }

  res.setHeader('RateLimit-Limit', MAX_REQUESTS);
  res.setHeader('RateLimit-Remaining', Math.max(0, MAX_REQUESTS - entry.count));
  res.setHeader('RateLimit-Reset', Math.ceil(entry.resetTime / 1000));

  if (entry.count > MAX_REQUESTS) {
    return res.status(429).json({
      message: 'Too many requests, please try again later.',
    });
  }

  next();
};

module.exports = limiter;
