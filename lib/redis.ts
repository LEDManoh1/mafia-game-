import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL;

const createRedisClient = () => {
    if (!redisUrl) {
        console.warn('MISSION WARNING: REDIS_URL is missing. State persistence disabled.');
        return null;
    }

    try {
        const client = new Redis(redisUrl, {
            lazyConnect: true, // Only connect when a command is sent
            connectTimeout: 1000, // Fail fast if connection takes > 1s
            maxRetriesPerRequest: 1, // Only retry once for performance
            retryStrategy: (times) => {
                if (times > 1) {
                    console.error('MISSION FAILURE: Redis connection retired too many times.');
                    return null;
                }
                return 50; // Very fast retry
            },
        });

        client.on('error', (err) => {
            console.error('MISSION DB ERROR:', err.message);
        });

        return client;
    } catch (error) {
        console.error('MISSION DB CRITICAL FAILURE:', error);
        return null;
    }
};

export const redis = createRedisClient();
