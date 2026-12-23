// Lightweight sliding-window in-memory rate limiter for single-instance / dev.
// Swap store with Redis (ioredis) in multi-instance production deployments.

const buckets = globalThis.__vibesphereRateLimit || new Map();
if (!globalThis.__vibesphereRateLimit) {
  globalThis.__vibesphereRateLimit = buckets;
}

export function checkRateLimit(key, { limit = 60, windowMs = 60_000 } = {}) {
  const now = Date.now();
  const windowStart = now - windowMs;
  const entry = buckets.get(key) || [];
  const fresh = entry.filter((ts) => ts > windowStart);

  if (fresh.length >= limit) {
    const retryAfter = Math.ceil((fresh[0] + windowMs - now) / 1000);
    return { allowed: false, remaining: 0, retryAfter };
  }

  fresh.push(now);
  buckets.set(key, fresh);
  return { allowed: true, remaining: Math.max(0, limit - fresh.length), retryAfter: 0 };
}

export function getClientIp(req) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}
