import { isIP } from "node:net";

const WINDOW_MS = 60_000;
const MAX_BUCKETS = 4096;

// Single-instance MVP. Without a verified trusted proxy, use a shared bucket
// instead of allowing callers to bypass limits using forged IP headers.
export function loginClientKey(headers: Headers, trustedHops: number): string {
  if (!Number.isInteger(trustedHops) || trustedHops < 1 || trustedHops > 5) return "shared";
  const chain = (headers.get("x-forwarded-for") ?? "").split(",").map((part) => part.trim());
  const ip = chain.at(-trustedHops);
  return ip && isIP(ip) ? ip.toLowerCase() : "shared";
}

export function createLoginLimiter() {
  const buckets = new Map<string, { count: number; expiresAt: number }>();
  return {
    // null means allowed, otherwise the Retry-After value in seconds.
    consume(key: string, now = Date.now()): number | null {
      let bucket = buckets.get(key);
      if (!bucket || bucket.expiresAt <= now) {
        if (buckets.size >= MAX_BUCKETS) {
          for (const [id, entry] of buckets) if (entry.expiresAt <= now) buckets.delete(id);
          if (buckets.size >= MAX_BUCKETS) return 60;
        }
        bucket = { count: 0, expiresAt: now + WINDOW_MS };
        buckets.set(key, bucket);
      }
      if (bucket.count >= 5) return Math.max(1, Math.ceil((bucket.expiresAt - now) / 1000));
      bucket.count++;
      return null;
    },
  };
}

export const loginLimiter = createLoginLimiter();
