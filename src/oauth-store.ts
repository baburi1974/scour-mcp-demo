import type { OAuthProxyStorage } from "mcp-use/oauth";

/**
 * Single-instance OAuth state store for the demo deployment (one container).
 * Values arrive already encrypted by the proxy and keys are token hashes.
 * Sign-ins reset on redeploy. For production, swap in postgresStorage or
 * redisStorage from "mcp-use/oauth/storage" so state is shared and durable.
 */
export function singleInstanceStore(): OAuthProxyStorage {
  const data = new Map<string, { value: string; expires: number }>();
  const live = (key: string) => {
    const e = data.get(key);
    if (!e) return undefined;
    if (e.expires <= Date.now()) {
      data.delete(key);
      return undefined;
    }
    return e;
  };
  // Periodic sweep so expired entries don't accumulate.
  setInterval(() => {
    const now = Date.now();
    for (const [k, e] of data) if (e.expires <= now) data.delete(k);
  }, 60_000).unref();

  return {
    async get(key) {
      return live(key)?.value;
    },
    async set(key, value, ttlSeconds) {
      data.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
    },
    async delete(key) {
      data.delete(key);
    },
    // Node is single-threaded: read + delete in one synchronous step is atomic.
    async take(key) {
      const e = live(key);
      data.delete(key);
      return e?.value;
    },
    async add(key, value, ttlSeconds) {
      if (live(key)) return false;
      data.set(key, { value, expires: Date.now() + ttlSeconds * 1000 });
      return true;
    },
  };
}
