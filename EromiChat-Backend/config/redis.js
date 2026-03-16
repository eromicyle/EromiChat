const { createClient } = require('redis');

let redisClient;

const connectRedis = async () => {
  try {
    redisClient = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });

    redisClient.on('error', (err) => console.error('Redis error:', err));

    await redisClient.connect();
    console.log('✅ Redis connected');
  } catch (error) {
    console.error('❌ Redis connection failed:', error.message);
    // Non-fatal — app can run without Redis (degraded caching)
  }
};

const getRedis = () => redisClient;

// Helpers
const setCache = async (key, value, ttlSeconds = 300) => {
  if (!redisClient) return;
  await redisClient.setEx(key, ttlSeconds, JSON.stringify(value));
};

const getCache = async (key) => {
  if (!redisClient) return null;
  const data = await redisClient.get(key);
  return data ? JSON.parse(data) : null;
};

const deleteCache = async (key) => {
  if (!redisClient) return;
  await redisClient.del(key);
};

module.exports = { connectRedis, getRedis, setCache, getCache, deleteCache };
