import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

export const SESSION_COOKIE_NAME = 'atom_session';

export interface SessionPayload {
  email: string;
  iat: number;
  exp: number;
}

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

let ephemeralSecret: string | undefined;

/**
 * Returns the HMAC secret for session tokens. In production an explicit
 * SESSION_SECRET is mandatory (fail closed); in development a random secret is
 * generated once per process, so sessions do not survive a restart.
 */
export function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured) {
    return configured;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'SESSION_SECRET must be set in production. Refusing to issue unsigned session cookies.'
    );
  }
  if (!ephemeralSecret) {
    ephemeralSecret = crypto.randomBytes(32).toString('hex');
    console.warn(
      '[Atom] SESSION_SECRET is not set; using an ephemeral secret. Sessions will be invalidated on restart.'
    );
  }
  return ephemeralSecret;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payloadB64).digest('base64url');
}

/** Creates a signed session token for an email address (stored normalized). */
export function createSessionToken(
  email: string,
  secret: string = getSessionSecret(),
  ttlMs: number = DEFAULT_TTL_MS
): string {
  const iat = Date.now();
  const payload: SessionPayload = {
    email: normalizeEmail(email),
    iat,
    exp: iat + ttlMs
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return `${payloadB64}.${signPayload(payloadB64, secret)}`;
}

/**
 * Verifies and decodes a session token. Returns null for any malformed,
 * tampered, or expired token and never throws.
 */
export function readSessionToken(
  token: string | undefined,
  secret: string = getSessionSecret()
): SessionPayload | null {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return null;
  }
  const [payloadB64, signatureB64] = parts;

  let actual: Buffer;
  let expected: Buffer;
  try {
    actual = Buffer.from(signatureB64, 'base64url');
    expected = Buffer.from(signPayload(payloadB64, secret), 'base64url');
  } catch {
    return null;
  }
  // timingSafeEqual throws when lengths differ; guard before comparing so
  // malformed input cannot turn a verification failure into an exception.
  if (actual.length !== expected.length || actual.length === 0) {
    return null;
  }
  if (!crypto.timingSafeEqual(actual, expected)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as Partial<SessionPayload>;
    if (
      typeof payload.email !== 'string' ||
      typeof payload.iat !== 'number' ||
      !Number.isFinite(payload.iat) ||
      typeof payload.exp !== 'number' ||
      !Number.isFinite(payload.exp) ||
      payload.exp <= Date.now()
    ) {
      return null;
    }
    return { email: normalizeEmail(payload.email), iat: payload.iat, exp: payload.exp };
  } catch {
    return null;
  }
}

/** Reads one cookie value from a raw Cookie header. */
export function parseCookieHeader(
  header: string | undefined,
  name: string
): string | undefined {
  if (!header) {
    return undefined;
  }
  for (const pair of header.split(';')) {
    const eq = pair.indexOf('=');
    if (eq < 0) continue;
    if (pair.slice(0, eq).trim() !== name) continue;
    const value = pair.slice(eq + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return undefined;
}

interface SessionRequest extends Request {
  atomAuth?: { email?: string };
}

/** Returns the email attached by attachSession, if the session was valid. */
export function getRequestEmail(req: Request): string | undefined {
  return (req as SessionRequest).atomAuth?.email;
}

/** Attaches the verified session email (or undefined) to every request. */
export function attachSession(req: Request, _res: Response, next: NextFunction): void {
  const token = parseCookieHeader(req.headers.cookie, SESSION_COOKIE_NAME);
  const payload = readSessionToken(token);
  (req as SessionRequest).atomAuth = { email: payload?.email };
  next();
}

/** Blocks unauthenticated requests to /api/* routes registered after it. */
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!getRequestEmail(req)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

function cookieFlags(): string {
  const secure =
    process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true'
      ? '; Secure'
      : '';
  return `; HttpOnly; Path=/; SameSite=Lax${secure}`;
}

/** Builds the Set-Cookie value for a signed session token (7 days). */
export function buildSessionCookie(token: string): string {
  return `${SESSION_COOKIE_NAME}=${token}${cookieFlags()}; Max-Age=604800`;
}

/** Builds the Set-Cookie value that removes the session cookie. */
export function buildClearSessionCookie(): string {
  return `${SESSION_COOKIE_NAME}=${cookieFlags()}; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}
