interface AttemptBucket {
  failures: number[];
}

const buckets = new Map<string, AttemptBucket>();

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_FAILURES = 5;

export function checkRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  bucket.failures = bucket.failures.filter((ts) => now - ts < WINDOW_MS);
  if (bucket.failures.length === 0) {
    buckets.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (bucket.failures.length >= MAX_FAILURES) {
    const oldest = bucket.failures[0];
    const retryAfterMs = Math.max(1000, WINDOW_MS - (now - oldest));
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { failures: [] };
  bucket.failures = bucket.failures.filter((ts) => now - ts < WINDOW_MS);
  bucket.failures.push(now);
  buckets.set(key, bucket);
}

export function clearFailedAttempts(key: string): void {
  buckets.delete(key);
}

export function resetAllRateLimits(): void {
  buckets.clear();
}

export function consumeActionRateLimit(
  key: string,
  maxPerWindow = 5,
  windowMs = WINDOW_MS
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const bucket = buckets.get(key) ?? { failures: [] };
  bucket.failures = bucket.failures.filter((ts) => now - ts < windowMs);
  if (bucket.failures.length >= maxPerWindow) {
    const oldest = bucket.failures[0];
    const retryAfterMs = Math.max(1000, windowMs - (now - oldest));
    buckets.set(key, bucket);
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }
  bucket.failures.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfterSeconds: 0 };
}
