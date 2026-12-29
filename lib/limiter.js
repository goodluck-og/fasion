// Fixed-window rate limiter. The store only needs increment(key, windowMs) -> count.
export function memoryStore(now = Date.now) {
  const windows = new Map();
  return {
    async increment(key, windowMs) {
      let entry = windows.get(key);
      if (!entry || now() >= entry.expires) entry = { count: 0, expires: now() + windowMs };
      entry.count += 1;
      windows.set(key, entry);
      return entry.count;
    },
  };
}

export function createLimiter(store, { max, windowMs }) {
  return async (key) => (await store.increment(key, windowMs)) <= max;
}
