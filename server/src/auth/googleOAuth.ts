import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { GoogleAuthStatus } from '@atom/shared';

const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send'
];

interface StoredTokenRow {
  provider: string;
  access_token: string;
  refresh_token: string | null;
  expires_at: number;
  scope: string | null;
  account_email: string | null;
}

export class GoogleOAuthManager {
  private readonly pendingStates = new Map<string, number>();

  constructor(private readonly db: DatabaseSync) {}

  private getClientId(): string {
    return process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
  }

  private getClientSecret(): string {
    return process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';
  }

  getRedirectUri(): string {
    return (
      process.env.GOOGLE_REDIRECT_URI?.trim() ||
      'http://localhost:8787/api/oauth/google/callback'
    );
  }

  isConfigured(): boolean {
    const id = this.getClientId();
    const secret = this.getClientSecret();
    return Boolean(
      id &&
        secret &&
        !id.startsWith('your-client-id') &&
        !secret.startsWith('your-client-secret')
    );
  }

  private getStoredToken(): StoredTokenRow | undefined {
    return this.db
      .prepare('SELECT * FROM oauth_tokens WHERE provider = ?')
      .get('google') as StoredTokenRow | undefined;
  }

  isConnected(): boolean {
    return Boolean(this.isConfigured() && this.getStoredToken()?.access_token);
  }

  getStatus(): GoogleAuthStatus {
    const row = this.getStoredToken();
    return {
      configured: this.isConfigured(),
      connected: Boolean(this.isConfigured() && row?.access_token),
      accountEmail: row?.account_email ?? undefined,
      redirectUri: this.getRedirectUri()
    };
  }

  createAuthUrl(): string {
    if (!this.isConfigured()) {
      throw new Error(
        'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set in .env.'
      );
    }
    const state = crypto.randomBytes(16).toString('hex');
    this.pendingStates.set(state, Date.now() + 10 * 60_000);

    const params = new URLSearchParams({
      client_id: this.getClientId(),
      redirect_uri: this.getRedirectUri(),
      response_type: 'code',
      scope: GOOGLE_SCOPES.join(' '),
      access_type: 'offline',
      prompt: 'consent',
      state
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async handleCallback(code: string, state: string): Promise<{ email?: string }> {
    const expiry = this.pendingStates.get(state);
    this.pendingStates.delete(state);
    if (!expiry || Date.now() > expiry) {
      throw new Error('Invalid or expired OAuth state. Please try connecting again.');
    }

    const body = new URLSearchParams({
      code,
      client_id: this.getClientId(),
      client_secret: this.getClientSecret(),
      redirect_uri: this.getRedirectUri(),
      grant_type: 'authorization_code'
    });

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
      error?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(
        tokenData.error_description || tokenData.error || 'Token exchange failed'
      );
    }

    // Fetch Gmail profile email for display
    let email: string | undefined;
    try {
      const profileRes = await fetch(
        'https://gmail.googleapis.com/gmail/v1/users/me/profile',
        { headers: { Authorization: `Bearer ${tokenData.access_token}` } }
      );
      if (profileRes.ok) {
        const profile = (await profileRes.json()) as { emailAddress?: string };
        email = profile.emailAddress;
      }
    } catch {
      // non-fatal
    }

    const existing = this.getStoredToken();
    const refreshToken = tokenData.refresh_token ?? existing?.refresh_token ?? null;
    const expiresAt = Date.now() + (tokenData.expires_in ?? 3600) * 1000;
    const now = new Date().toISOString();

    this.db
      .prepare(
        `INSERT INTO oauth_tokens (provider, access_token, refresh_token, expires_at, scope, account_email, updated_at)
         VALUES ('google', ?, ?, ?, ?, ?, ?)
         ON CONFLICT(provider) DO UPDATE SET
           access_token = excluded.access_token,
           refresh_token = COALESCE(excluded.refresh_token, oauth_tokens.refresh_token),
           expires_at = excluded.expires_at,
           scope = excluded.scope,
           account_email = COALESCE(excluded.account_email, oauth_tokens.account_email),
           updated_at = excluded.updated_at`
      )
      .run(
        tokenData.access_token,
        refreshToken,
        expiresAt,
        tokenData.scope ?? GOOGLE_SCOPES.join(' '),
        email ?? null,
        now
      );

    // Enable calendar and gmail connectors automatically once connected
    this.db
      .prepare(
        `UPDATE connector_configs SET enabled = 1, updated_at = ? WHERE connector_id IN ('calendar', 'gmail')`
      )
      .run(now);

    return { email };
  }

  async getValidAccessToken(): Promise<string> {
    if (!this.isConfigured()) {
      throw new Error('Google OAuth is not configured in .env.');
    }
    const row = this.getStoredToken();
    if (!row) {
      throw new Error('Google account is not connected yet.');
    }

    // Reuse if valid for at least 60 more seconds
    if (Date.now() < row.expires_at - 60_000) {
      return row.access_token;
    }

    if (!row.refresh_token) {
      throw new Error('Google OAuth token expired and no refresh token is stored. Reconnect Google.');
    }

    const body = new URLSearchParams({
      refresh_token: row.refresh_token,
      client_id: this.getClientId(),
      client_secret: this.getClientSecret(),
      grant_type: 'refresh_token'
    });

    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body
    });

    const data = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: string;
      error_description?: string;
    };

    if (!res.ok || !data.access_token) {
      throw new Error(
        `Google token refresh failed (${data.error_description || data.error || res.status}). Reconnect Google.`
      );
    }

    const nextExpiresAt = Date.now() + (data.expires_in ?? 3600) * 1000;
    this.db
      .prepare(
        `UPDATE oauth_tokens SET access_token = ?, expires_at = ?, updated_at = ? WHERE provider = 'google'`
      )
      .run(data.access_token, nextExpiresAt, new Date().toISOString());

    return data.access_token;
  }

  disconnect(): void {
    this.db.prepare(`DELETE FROM oauth_tokens WHERE provider = 'google'`).run();
  }
}
