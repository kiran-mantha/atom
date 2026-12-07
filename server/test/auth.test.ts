import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { WebSocket } from 'ws';
import {
  SESSION_COOKIE_NAME,
  buildClearSessionCookie,
  buildSessionCookie,
  createSessionToken,
  getSessionSecret,
  parseCookieHeader,
  readSessionToken
} from '../src/auth/session.js';
import { GoogleLoginOAuthManager, LoginDeniedError } from '../src/auth/loginOAuth.js';
import { createAtomApp } from '../src/index.js';
import { openAtomDatabase } from '../src/db/client.js';

/** Applies env overrides for the duration of `fn` and restores them afterwards. */
async function withEnv(
  overrides: Record<string, string | undefined>,
  fn: () => void | Promise<void>
): Promise<void> {
  const saved = new Map<string, string | undefined>();
  for (const [key, value] of Object.entries(overrides)) {
    saved.set(key, process.env[key]);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    await fn();
  } finally {
    for (const [key, value] of saved) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('getAllowedEmails parses and normalizes ALLOWED_USER_EMAILS, failing closed when empty', async () => {
  await withEnv({ ALLOWED_USER_EMAILS: ' User1@Gmail.com , user2@gmail.com ,, ' }, () => {
    assert.deepEqual(GoogleLoginOAuthManager.getAllowedEmails(), [
      'user1@gmail.com',
      'user2@gmail.com'
    ]);

    const manager = new GoogleLoginOAuthManager();
    assert.equal(manager.isEmailAllowed(' user1@GMAIL.com '), true);
    assert.equal(manager.isEmailAllowed('USER2@gmail.com'), true);
    assert.equal(manager.isEmailAllowed('nobody@gmail.com'), false);
  });

  for (const value of [undefined, '', ' , , ']) {
    await withEnv({ ALLOWED_USER_EMAILS: value }, () => {
      assert.deepEqual(GoogleLoginOAuthManager.getAllowedEmails(), []);
      assert.equal(new GoogleLoginOAuthManager().isEmailAllowed('user1@gmail.com'), false);
    });
  }
});

test('session tokens reject tampering, wrong secrets, expiry and malformed input', async () => {
  const secret = 'fixed-test-secret';
  const token = createSessionToken('  User1@Gmail.com  ', secret);

  const payload = readSessionToken(token, secret);
  assert.ok(payload);
  assert.equal(payload.email, 'user1@gmail.com');
  assert.equal(typeof payload.iat, 'number');
  assert.ok(payload.exp > payload.iat);

  const [payloadB64, signatureB64] = token.split('.');
  assert.ok(payloadB64 && signatureB64);
  const flip = (value: string) => `${value[0] === 'A' ? 'B' : 'A'}${value.slice(1)}`;

  assert.equal(readSessionToken(`${flip(payloadB64)}.${signatureB64}`, secret), null);
  assert.equal(readSessionToken(`${payloadB64}.${flip(signatureB64)}`, secret), null);
  assert.equal(readSessionToken(token, 'wrong-secret'), null);

  // Already-expired token and a short-lived token that expires on a real tick.
  assert.equal(readSessionToken(createSessionToken('a@b.com', secret, -1), secret), null);
  const shortLived = createSessionToken('a@b.com', secret, 1);
  await new Promise<void>((resolve) => setTimeout(resolve, 10));
  assert.equal(readSessionToken(shortLived, secret), null);

  for (const malformed of ['', 'a', 'a.b.c', 'not_base64!.sig', `${payloadB64}.`, `.${signatureB64}`]) {
    assert.doesNotThrow(() => {
      assert.equal(readSessionToken(malformed, secret), null);
    });
  }
});

test('cookie parsing decodes values and session cookies are safe by default', () => {
  assert.equal(
    parseCookieHeader('foo=bar; atom_session=abc%2Fdef; other=x', SESSION_COOKIE_NAME),
    'abc/def'
  );
  assert.equal(parseCookieHeader(undefined, SESSION_COOKIE_NAME), undefined);
  assert.equal(parseCookieHeader('foo=bar', SESSION_COOKIE_NAME), undefined);
  // Malformed percent-encoding must not throw; the raw value is returned.
  assert.equal(parseCookieHeader('atom_session=%E0%A4%A', SESSION_COOKIE_NAME), '%E0%A4%A');

  const savedNodeEnv = process.env.NODE_ENV;
  const savedSecure = process.env.COOKIE_SECURE;
  try {
    process.env.NODE_ENV = 'test';
    delete process.env.COOKIE_SECURE;

    const cookie = buildSessionCookie('token');
    assert.match(cookie, /^atom_session=token;/);
    assert.match(cookie, /HttpOnly/);
    assert.match(cookie, /SameSite=Lax/);
    assert.match(cookie, /Path=\//);
    assert.match(cookie, /Max-Age=604800/);
    assert.doesNotMatch(cookie, /Secure/);

    process.env.COOKIE_SECURE = 'true';
    assert.match(buildSessionCookie('token'), /Secure/);

    delete process.env.COOKIE_SECURE;
    const clear = buildClearSessionCookie();
    assert.match(clear, /Max-Age=0/);
    assert.match(clear, /HttpOnly/);
    assert.doesNotMatch(clear, /Secure/);

    process.env.NODE_ENV = 'production';
    assert.match(buildSessionCookie('token'), /Secure/);
  } finally {
    if (savedNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = savedNodeEnv;
    if (savedSecure === undefined) delete process.env.COOKIE_SECURE;
    else process.env.COOKIE_SECURE = savedSecure;
  }
});

test('production refuses to issue session cookies without an explicit secret', async () => {
  await withEnv({ NODE_ENV: 'production', SESSION_SECRET: undefined }, () => {
    assert.throws(() => getSessionSecret(), /SESSION_SECRET must be set in production/);
  });
});

test('login callback verifies Google identity and enforces the allowlist', async () => {
  const originalFetch = globalThis.fetch;
  await withEnv(
    {
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
      ALLOWED_USER_EMAILS: 'user1@gmail.com'
    },
    async () => {
      const manager = new GoogleLoginOAuthManager();
      const authUrl = new URL(manager.createAuthUrl());
      assert.equal(authUrl.searchParams.get('scope'), 'openid email profile');
      const firstState = authUrl.searchParams.get('state');
      assert.ok(firstState);

      let userInfo: Record<string, unknown> = {};
      let fetchCalls: string[] = [];
      globalThis.fetch = (async (input: unknown) => {
        const url = typeof input === 'string' ? input : (input as URL).toString();
        fetchCalls.push(url);
        if (url.startsWith('https://oauth2.googleapis.com/token')) {
          return { ok: true, json: async () => ({ access_token: 'tok' }) };
        }
        if (url.startsWith('https://openidconnect.googleapis.com/')) {
          return { ok: true, json: async () => userInfo };
        }
        throw new Error(`Unexpected fetch to ${url}`);
      }) as unknown as typeof fetch;

      const nextState = (): string => {
        const state = new URL(manager.createAuthUrl()).searchParams.get('state');
        assert.ok(state);
        return state;
      };

      try {
        userInfo = { email: 'User1@Gmail.com', email_verified: true };
        assert.deepEqual(await manager.handleCallback('code-ok', firstState), {
          email: 'user1@gmail.com'
        });
        assert.equal(fetchCalls.length, 2);

        userInfo = { email: 'user1@gmail.com', email_verified: 'true' };
        assert.deepEqual(await manager.handleCallback('code-string-verified', nextState()), {
          email: 'user1@gmail.com'
        });

        userInfo = { email: 'user1@gmail.com', email_verified: false };
        await assert.rejects(
          manager.handleCallback('code-unverified', nextState()),
          (err: unknown) => {
            assert.ok(err instanceof LoginDeniedError);
            assert.equal(err.status, 403);
            return true;
          }
        );

        userInfo = { email: 'intruder@gmail.com', email_verified: true };
        await assert.rejects(manager.handleCallback('code-denied', nextState()), (err: unknown) => {
          assert.ok(err instanceof LoginDeniedError);
          assert.equal(err.status, 403);
          return true;
        });

        // A bad state must be rejected before any network call happens.
        fetchCalls = [];
        await assert.rejects(
          manager.handleCallback('code-bad-state', 'not-a-real-state'),
          /Invalid or expired OAuth state/
        );
        assert.equal(fetchCalls.length, 0);
      } finally {
        globalThis.fetch = originalFetch;
      }
    }
  );
});

interface TestServerContext {
  baseUrl: string;
  port: number;
}

/** Boots an isolated in-memory Atom server with a fixed session secret. */
async function withAtomServer(fn: (ctx: TestServerContext) => Promise<void>): Promise<void> {
  const saved = {
    SESSION_SECRET: process.env.SESSION_SECRET,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
    COOKIE_SECURE: process.env.COOKIE_SECURE,
    ATOM_DB_PATH: process.env.ATOM_DB_PATH
  };
  process.env.SESSION_SECRET = 'test-secret';
  process.env.GEMINI_API_KEY = ''; // prevents any real Gemini probe
  process.env.NODE_ENV = 'test';
  delete process.env.COOKIE_SECURE;
  delete process.env.ATOM_DB_PATH;

  const { server, db } = createAtomApp(':memory:');
  try {
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const address = server.address();
    assert.ok(address && typeof address === 'object');
    await fn({ baseUrl: `http://127.0.0.1:${address.port}`, port: address.port });
  } finally {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        server.closeAllConnections();
        resolve();
      }, 3000);
      timer.unref();
      server.close((err) => {
        clearTimeout(timer);
        if (err) reject(err);
        else resolve();
      });
    });
    db.close();
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test('HTTP routes gate private endpoints while keeping auth and health public', async () => {
  await withAtomServer(async ({ baseUrl }) => {
    for (const route of ['/api/bootstrap', '/api/settings/persona', '/api/oauth/google/status']) {
      const res = await fetch(`${baseUrl}${route}`, { redirect: 'manual' });
      assert.equal(res.status, 401, `${route} must require auth`);
      assert.deepEqual(await res.json(), { error: 'Unauthorized' });
    }

    const health = await fetch(`${baseUrl}/api/health`, { redirect: 'manual' });
    assert.equal(health.status, 200);

    const meAnonymous = await fetch(`${baseUrl}/api/auth/me`, { redirect: 'manual' });
    assert.equal(meAnonymous.status, 200);
    assert.deepEqual(await meAnonymous.json(), { authenticated: false });

    const token = createSessionToken('User1@gmail.com', 'test-secret');
    const authed = {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` },
      redirect: 'manual' as const
    };

    const me = await fetch(`${baseUrl}/api/auth/me`, authed);
    assert.equal(me.status, 200);
    assert.deepEqual(await me.json(), { authenticated: true, email: 'user1@gmail.com' });

    const bootstrap = await fetch(`${baseUrl}/api/bootstrap`, authed);
    assert.equal(bootstrap.status, 200);

    const [payloadB64, signatureB64] = token.split('.');
    assert.ok(payloadB64 && signatureB64);
    const last = signatureB64.at(-1) ?? 'A';
    const tampered = `${payloadB64}.${signatureB64.slice(0, -1)}${last === 'A' ? 'B' : 'A'}`;
    const tamperedRes = await fetch(`${baseUrl}/api/bootstrap`, {
      headers: { Cookie: `${SESSION_COOKIE_NAME}=${tampered}` },
      redirect: 'manual'
    });
    assert.equal(tamperedRes.status, 401);

    const logout = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      redirect: 'manual'
    });
    assert.equal(logout.status, 200);
    assert.match(logout.headers.get('set-cookie') ?? '', /Max-Age=0/);

    for (const route of ['/data/atom.db', '/data/atom.db-wal', '/atom.db']) {
      const res = await fetch(`${baseUrl}${route}`, { redirect: 'manual' });
      assert.equal(res.status, 404, `${route} must never be served`);
    }
  });
});

test('WebSocket upgrade requires a valid session cookie', async () => {
  await withAtomServer(async ({ port }) => {
    const url = `ws://127.0.0.1:${port}/ws`;
    const token = createSessionToken('User1@gmail.com', 'test-secret');

    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(url);
      let settled = false;
      let timer: NodeJS.Timeout;
      const finish = (err?: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (err) reject(err);
        else resolve();
      };
      timer = setTimeout(() => {
        ws.terminate();
        finish(new Error('timed out waiting for the 401 upgrade rejection'));
      }, 3000);

      ws.on('unexpected-response', (_req, res) => {
        try {
          assert.equal(res.statusCode, 401);
          finish();
        } catch (err) {
          finish(err);
        }
      });
      ws.on('open', () => {
        ws.close();
        finish(new Error('unauthorized WebSocket upgrade was accepted'));
      });
      ws.on('error', finish);
    });

    await new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(url, {
        headers: { Cookie: `${SESSION_COOKIE_NAME}=${token}` }
      });
      let settled = false;
      let timer: NodeJS.Timeout;
      const finish = (err?: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (err) reject(err);
        else resolve();
      };
      timer = setTimeout(() => {
        ws.terminate();
        finish(new Error('timed out waiting for the authenticated WebSocket to open'));
      }, 3000);

      ws.on('open', () => {
        finish();
        ws.close();
      });
      ws.on('error', finish);
    });
  });
});

test('openAtomDatabase honors ATOM_DB_PATH and keeps :memory: file-free', async () => {
  const previous = process.env.ATOM_DB_PATH;
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'atom-db-test-'));
  try {
    const dbPath = path.join(tempRoot, 'nested', 'atom.db');
    process.env.ATOM_DB_PATH = dbPath;

    const opened = openAtomDatabase();
    assert.equal(opened.dbPath, dbPath);
    assert.equal(fs.existsSync(dbPath), true);
    opened.db.close();

    if (process.platform !== 'win32') {
      assert.equal(fs.statSync(dbPath).mode & 0o777, 0o600);
      assert.equal(fs.statSync(path.dirname(dbPath)).mode & 0o777, 0o700);
    }

    // Explicit :memory: must win over ATOM_DB_PATH and create no directories.
    const skippedPath = path.join(tempRoot, 'memory-should-not-exist', 'atom.db');
    process.env.ATOM_DB_PATH = skippedPath;
    const memory = openAtomDatabase(':memory:');
    assert.equal(memory.dbPath, ':memory:');
    const row = memory.db.prepare('SELECT 1 AS ok').get() as { ok: number } | undefined;
    assert.equal(row?.ok, 1);
    memory.db.close();
    assert.equal(fs.existsSync(path.dirname(skippedPath)), false);
  } finally {
    if (previous === undefined) delete process.env.ATOM_DB_PATH;
    else process.env.ATOM_DB_PATH = previous;
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
});
