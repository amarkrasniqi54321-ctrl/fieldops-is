export function createSuggestionLimiter(limit = 5, windowMs = 60_000) {
  const calls = new Map<string, number[]>();
  return {
    allow(userId: string, now = Date.now()): boolean {
      const recent = (calls.get(userId) ?? []).filter(time => time > now - windowMs);
      if (recent.length >= limit) { calls.set(userId, recent); return false; }
      recent.push(now);
      calls.set(userId, recent);
      return true;
    },
  };
}
