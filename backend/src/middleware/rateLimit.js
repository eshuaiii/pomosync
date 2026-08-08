const buckets = new Map();

function rateLimit({ windowMs = 60 * 1000, max = 10 } = {}) {
  return (req, res, next) => {
    const now = Date.now();
    if (buckets.size > 1000) {
      for (const [key, bucket] of buckets) {
        if (now - bucket.start > windowMs) buckets.delete(key);
      }
    }

    const key = String(req.user?._id ?? req.ip);
    const bucket = buckets.get(key);
    if (!bucket || now - bucket.start > windowMs) {
      buckets.set(key, { start: now, count: 1 });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > max) {
      return res.status(429).json({
        error: {
          code: 'TOO_MANY_ATTEMPTS',
          message: 'Too many join attempts. Try again in a minute.',
        },
      });
    }
    next();
  };
}

module.exports = { rateLimit };
