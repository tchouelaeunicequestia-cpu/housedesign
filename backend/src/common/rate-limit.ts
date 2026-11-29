import type { NextFunction, Request, Response } from 'express';

/**
 * Small in-memory rate limiter, per client IP. It suits a single backend
 * process; counters reset on restart and are not shared between instances.
 */
export function rateLimit(max: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== 'POST') return next();

    const now = Date.now();
    if (hits.size > 10_000) {
      for (const [key, value] of hits) if (value.resetAt <= now) hits.delete(key);
    }

    const key = req.ip ?? 'unknown';
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    if (++entry.count > max) {
      res.setHeader('Retry-After', Math.ceil((entry.resetAt - now) / 1000));
      return res.status(429).json({ statusCode: 429, message: 'Too many requests. Try again later.' });
    }
    next();
  };
}
