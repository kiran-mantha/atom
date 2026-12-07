import type { NextFunction, Request, Response } from 'express';

const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

/**
 * Browser origins allowed to talk to this server: the configured CLIENT_ORIGIN
 * plus this server's own origin (a same-origin request). A missing Origin
 * header (curl, server-to-server, same-origin GET) is always allowed.
 */
export function isAllowedOrigin(origin: string | undefined, req?: Request): boolean {
  if (!origin) {
    return true;
  }
  const configured = process.env.CLIENT_ORIGIN?.trim();
  if (configured && origin === configured) {
    return true;
  }
  // req.protocol honors `trust proxy`, so this matches the origin the browser
  // sees when TLS terminates at Nginx in front of us.
  if (req && origin === `${req.protocol}://${req.headers.host}`) {
    return true;
  }
  return false;
}

/**
 * Baseline security headers for every response. Nginx/TLS terminates in front
 * of this process, so `req.secure` reflects X-Forwarded-Proto and HSTS is only
 * emitted for requests that actually arrived over HTTPS.
 */
export function securityHeaders(req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'microphone=(self), geolocation=()');
  res.setHeader('Content-Security-Policy', CSP);
  if (req.secure) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

const AUTH_RATE_LIMIT_MAX = 10;
const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60_000;
const authAttempts = new Map<string, { count: number; resetAt: number }>();

/** Clears login rate-limit state (used by tests). */
export function resetAuthRateLimit(): void {
  authAttempts.clear();
}

/** Per-IP limiter for the Google login flow (start + callback): 10 attempts / 15 min. */
export function authRateLimit(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  for (const [key, entry] of authAttempts) {
    if (entry.resetAt <= now) authAttempts.delete(key);
  }

  const key = req.ip || 'unknown';
  const entry = authAttempts.get(key);
  if (!entry) {
    authAttempts.set(key, { count: 1, resetAt: now + AUTH_RATE_LIMIT_WINDOW_MS });
    next();
    return;
  }
  if (entry.count >= AUTH_RATE_LIMIT_MAX) {
    res.status(429).json({ error: 'Too many attempts. Try again later.' });
    return;
  }
  entry.count += 1;
  next();
}

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Rejects state-changing /api requests whose Origin is neither CLIENT_ORIGIN
 * nor this server's own origin. Requests with no Origin header (curl,
 * server-to-server, tests) are allowed.
 */
export function csrfOriginCheck(req: Request, res: Response, next: NextFunction): void {
  if (!UNSAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  if (isAllowedOrigin(req.headers.origin, req)) {
    next();
    return;
  }
  res.status(403).json({ error: 'Invalid origin' });
}
