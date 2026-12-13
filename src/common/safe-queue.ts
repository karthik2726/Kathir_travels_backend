import type { Logger } from '@nestjs/common';
import type { JobsOptions, Queue } from 'bullmq';

export function areBullWorkersEnabled(): boolean {
  if (process.env.VERCEL === '1' || process.env.DISABLE_WORKERS === 'true') return false;
  const raw = process.env.REDIS_URL?.trim();
  if (!raw) return false;
  try {
    new URL(raw);
    return true;
  } catch {
    return false;
  }
}

export function buildRedisConnection(rawUrl?: string) {
  const trimmed = rawUrl?.trim();
  const isServerless = process.env.VERCEL === '1';

  if (trimmed) {
    try {
      const u = new URL(trimmed);
      return {
        host: u.hostname,
        port: Number(u.port || 6379),
        username: u.username || undefined,
        password: u.password ? decodeURIComponent(u.password) : undefined,
        tls: u.protocol === 'rediss:' ? {} : undefined,
        lazyConnect: isServerless,
        enableOfflineQueue: !isServerless,
        maxRetriesPerRequest: null as null,
        retryStrategy: isServerless
          ? () => null
          : (times: number) => Math.min(times * 500, 10_000),
      };
    } catch {
      // Fall through to safe offline connection when REDIS_URL is invalid.
    }
  }

  return {
    host: '127.0.0.1',
    port: 6379,
    lazyConnect: true,
    enableOfflineQueue: false,
    maxRetriesPerRequest: null as null,
    retryStrategy: () => null,
  };
}

/**
 * Enqueues a BullMQ job without blocking HTTP requests when Redis is offline.
 */
export async function tryEnqueue<T>(
  queue: Queue,
  name: string,
  data: T,
  opts: JobsOptions,
  logger: Logger,
): Promise<boolean> {
  if (!process.env.REDIS_URL?.trim()) {
    logger.warn(`Queue "${queue.name}" skipped "${name}" because REDIS_URL is not configured.`);
    return false;
  }

  try {
    const client = await Promise.race([
      queue.client,
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 250)),
    ]);
    if (!client || client.status !== 'ready') {
      logger.warn(`Queue "${queue.name}" skipped "${name}" because Redis is not ready.`);
      return false;
    }
    await Promise.race([
      queue.add(name, data, opts),
      new Promise<never>((_, reject) => setTimeout(() => reject(new Error('Queue timeout')), 800)),
    ]);
    return true;
  } catch (error) {
    logger.warn(
      `Queue "${queue.name}" failed to enqueue "${name}": ${error instanceof Error ? error.message : 'unknown error'}`,
    );
    return false;
  }
}
