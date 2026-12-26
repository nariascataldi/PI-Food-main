/**
 * Creates a cache service backed by Redis (via ioredis) when configured,
 * with transparent fallback to an in-memory TTL Map.
 * @param {{ redisClient?: object | null, redisUrl?: string }} [options]
 */
function createCacheService({ redisClient = null, redisUrl } = {}) {
  const memoryStore = new Map();
  const knownKeys = new Set();

  let client = redisClient;
  if (!client && redisUrl) {
    const Redis = require('ioredis');
    client = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
    });
    if (typeof client.on === 'function') {
      client.on('error', () => {});
    }
  }

  function readFromMemory(key) {
    const entry = memoryStore.get(key);
    if (!entry) return null;
    if (Date.now() >= entry.expiresAt) {
      memoryStore.delete(key);
      knownKeys.delete(key);
      return null;
    }
    return entry.value;
  }

  async function get(key) {
    if (client) {
      try {
        const raw = await client.get(key);
        if (raw !== null && raw !== undefined) {
          return JSON.parse(raw);
        }
      } catch (_err) {
        // Fallback transparently to in-memory cache when Redis is unavailable.
      }
    }
    return readFromMemory(key);
  }

  async function set(key, value, ttlMs) {
    knownKeys.add(key);
    memoryStore.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });

    if (client) {
      try {
        await client.set(key, JSON.stringify(value), 'PX', ttlMs);
      } catch (_err) {
        // Memory store already holds the entry as fallback.
      }
    }
  }

  function del(key) {
    memoryStore.delete(key);
    knownKeys.delete(key);
    if (client && typeof client.del === 'function') {
      return Promise.resolve(client.del(key)).catch(() => {});
    }
    return Promise.resolve();
  }

  function clear() {
    const keysToDelete = Array.from(knownKeys);
    memoryStore.clear();
    knownKeys.clear();
    if (client && typeof client.del === 'function' && keysToDelete.length > 0) {
      return Promise.resolve(client.del(...keysToDelete)).catch(() => {});
    }
    return Promise.resolve();
  }

  function getBackendType() {
    return client ? 'redis' : 'memory';
  }

  return {
    get,
    set,
    del,
    clear,
    getBackendType,
  };
}

const cacheService = createCacheService({
  redisUrl: process.env.REDIS_URL,
});

module.exports = {
  createCacheService,
  cacheService,
};
