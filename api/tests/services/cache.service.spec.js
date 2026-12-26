const { expect } = require('chai');
const { createCacheService } = require('../../src/services/cache.service');

describe('cache.service', () => {
  describe('in-memory backend', () => {
    it('reports memory backend when no Redis client or URL is provided', () => {
      const cache = createCacheService();
      expect(cache.getBackendType()).to.equal('memory');
    });

    it('stores and retrieves values before TTL expiration', async () => {
      const cache = createCacheService();
      await cache.set('recipes:all', [{ id: 1, title: 'Pasta' }], 5000);
      const value = await cache.get('recipes:all');
      expect(value).to.deep.equal([{ id: 1, title: 'Pasta' }]);
    });

    it('expires values after TTL elapses', async () => {
      const cache = createCacheService();
      await cache.set('short', { ok: true }, 15);
      await new Promise((resolve) => setTimeout(resolve, 25));
      const value = await cache.get('short');
      expect(value).to.equal(null);
    });

    it('deletes a single key with del()', async () => {
      const cache = createCacheService();
      await cache.set('k1', 'v1', 5000);
      await cache.set('k2', 'v2', 5000);
      await cache.del('k1');
      expect(await cache.get('k1')).to.equal(null);
      expect(await cache.get('k2')).to.equal('v2');
    });

    it('clears all keys synchronously in memory with clear()', async () => {
      const cache = createCacheService();
      await cache.set('k1', 'v1', 5000);
      cache.clear();
      expect(await cache.get('k1')).to.equal(null);
    });
  });

  describe('Redis backend (mocked client)', () => {
    it('reports redis backend, serializes JSON with PX TTL, and reads back', async () => {
      const store = new Map();
      const calls = [];
      const mockRedis = {
        get: async (key) => {
          calls.push(['get', key]);
          return store.has(key) ? store.get(key) : null;
        },
        set: async (key, val, mode, ttl) => {
          calls.push(['set', key, val, mode, ttl]);
          store.set(key, val);
        },
        del: async (...keys) => {
          calls.push(['del', ...keys]);
          keys.forEach((k) => store.delete(k));
        },
      };

      const cache = createCacheService({ redisClient: mockRedis });
      expect(cache.getBackendType()).to.equal('redis');

      const payload = [{ id: 10, title: 'Tacos' }];
      await cache.set('spoonacular:recipes', payload, 60000);
      expect(calls[0]).to.deep.equal([
        'set',
        'spoonacular:recipes',
        JSON.stringify(payload),
        'PX',
        60000,
      ]);

      // Create another instance sharing mockRedis to prove Redis hit (empty memoryStore)
      const reader = createCacheService({ redisClient: mockRedis });
      const fetched = await reader.get('spoonacular:recipes');
      expect(fetched).to.deep.equal(payload);

      await cache.clear();
      expect(store.size).to.equal(0);
    });

    it('falls back transparently to memory when Redis get/set throws', async () => {
      const failingRedis = {
        get: async () => {
          throw new Error('Redis connection refused');
        },
        set: async () => {
          throw new Error('Redis connection refused');
        },
        del: async () => {
          throw new Error('Redis connection refused');
        },
      };

      const cache = createCacheService({ redisClient: failingRedis });
      await cache.set('fallback:key', { data: 42 }, 5000);
      const value = await cache.get('fallback:key');
      expect(value).to.deep.equal({ data: 42 });

      await cache.del('fallback:key');
      expect(await cache.get('fallback:key')).to.equal(null);
    });
  });
});
