import memjs from 'memjs';

const memcachedUrl = process.env.MEMCACHED_URL || 'localhost:11211';
const client = memjs.Client.create(memcachedUrl);

const VERSION_KEY = 'catalog_version';
const CACHE_TTL = 90; // Время жизни кэша: 90 секунд (по ТЗ: 60–120 сек)

export const getCatalogVersion = async (): Promise<number> => {
  try {
    const { value } = await client.get(VERSION_KEY);
    if (!value) {
      await client.set(VERSION_KEY, '1', { expires: 0 });
      return 1;
    }
    return parseInt(value.toString(), 10) || 1;
  } catch (err) {
    console.error('Memcached getVersion error:', err);
    return 1;
  }
};

export const invalidateCatalogCache = async (): Promise<void> => {
  try {
    const currentVersion = await getCatalogVersion();
    await client.set(VERSION_KEY, String(currentVersion + 1), { expires: 0 });
  } catch (err) {
    console.error('Memcached invalidate error:', err);
  }
};

export const getCachedData = async <T>(key: string): Promise<T | null> => {
  try {
    const { value } = await client.get(key);
    if (!value) return null;
    return JSON.parse(value.toString()) as T;
  } catch {
    return null;
  }
};

export const setCachedData = async (key: string, data: unknown): Promise<void> => {
  try {
    await client.set(key, JSON.stringify(data), { expires: CACHE_TTL });
  } catch (err) {
    console.error('Memcached set error:', err);
  }
};
