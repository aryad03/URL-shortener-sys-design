import Redis from 'ioredis';

// Connect to local Redis instance (default 127.0.0.1:6379)
// In a real production system, we would use environment variables:
// const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const redis = new Redis({
  host: '127.0.0.1',
  port: 6379,
});

redis.on('connect', () => {
    console.log('✅ Connected to Redis successfully');
});

redis.on('error', (err) => {
    console.error('❌ Redis Connection Error:', err);
});

export default redis;
