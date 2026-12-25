const Redis = require('ioredis');

const DEFAULT_TTL_SECONDS = 300;
const memoryCache = new Map();

let redisClient = null;
let redisReady = false;

function initRedis() {
  if (redisClient || process.env.NODE_ENV === 'test' || !process.env.REDIS_URL) {
    return null;
  }

  try {
    const redisUrl = process.env.REDIS_URL;
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      enableOfflineQueue: false,
      lazyConnect: true,
      ...(redisUrl.startsWith('rediss://') ? { tls: {} } : {}),
      retryStrategy: (times) => (times > 2 ? null : 500),
    });

    redisClient.on('ready', () => {
      redisReady = true;
    });

    redisClient.on('error', () => {
      redisReady = false;
    });

    redisClient.on('close', () => {
      redisReady = false;
    });

    redisClient.connect().catch(() => {
      redisReady = false;
    });
  } catch {
    redisReady = false;
    redisClient = null;
  }

  return redisClient;
}

initRedis();

function buildReportCacheKey(userId, type, dateStr) {
  return `sweety:report:${userId}:${type}:${dateStr}`;
}

async function getCachedValue(key) {
  if (redisReady && redisClient) {
    try {
      const raw = await redisClient.get(key);
      if (raw) {
        return { hit: true, backend: 'redis', value: JSON.parse(raw) };
      }
    } catch {
      // fall through to memory cache
    }
  }

  const entry = memoryCache.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return { hit: true, backend: 'memory', value: entry.value };
  }
  if (entry) {
    memoryCache.delete(key);
  }

  return { hit: false, backend: redisReady ? 'redis' : 'memory', value: null };
}

async function setCachedValue(key, value, ttlSeconds = DEFAULT_TTL_SECONDS) {
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });

  if (redisReady && redisClient) {
    try {
      await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      // memory cache already holds value
    }
  }
}

async function invalidateUserReportCache(userId) {
  const prefix = `sweety:report:${userId}:`;

  for (const key of memoryCache.keys()) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }

  if (redisReady && redisClient) {
    try {
      const keys = await redisClient.keys(`${prefix}*`);
      if (keys.length > 0) {
        await redisClient.del(...keys);
      }
    } catch {
      // ignore redis errors during invalidation
    }
  }
}

function clearMemoryCache() {
  memoryCache.clear();
}

function getCacheBackendStatus() {
  return redisReady ? 'redis' : 'memory-fallback';
}

async function closeCache() {
  if (redisClient) {
    try {
      await redisClient.quit();
    } catch {
      redisClient.disconnect();
    }
    redisClient = null;
    redisReady = false;
  }
}

module.exports = {
  buildReportCacheKey,
  getCachedValue,
  setCachedValue,
  invalidateUserReportCache,
  clearMemoryCache,
  getCacheBackendStatus,
  closeCache,
};
