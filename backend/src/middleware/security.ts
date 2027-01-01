import type { MiddlewareHandler } from 'hono';
import { cors } from 'hono/cors';

export function checkAuthOrigin(req: Request, allowedOrigin: string): boolean {
  if (req.headers.get('sec-fetch-site') === 'cross-site') return false;
  const reqOrigin = req.headers.get('origin');
  if (reqOrigin && reqOrigin !== allowedOrigin) return false;
  return true;
}

export function createRateLimiter(max = 10, windowMs = 15 * 60_000) {
  const attempts = new Map<string, { count: number; resetAt: number }>();
  return {
    isLimited(key: string): boolean {
      const now = Date.now();
      const entry = attempts.get(key);
      if (!entry || entry.resetAt <= now) {
        attempts.set(key, { count: 1, resetAt: now + windowMs });
        return false;
      }
      entry.count++;
      return entry.count > max;
    },
    clear(key: string) {
      attempts.delete(key);
    },
  };
}

export const securityHeaders: MiddlewareHandler = async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'no-referrer');
  c.header('X-Frame-Options', 'DENY');
};

export function apiCors(origin: string) {
  return cors({
    origin,
    allowHeaders: ['Content-Type', 'X-Genesis', 'X-Upload-Id', 'X-Chunk-Index'],
    allowMethods: ['GET', 'POST', 'OPTIONS'],
    credentials: true,
  });
}
