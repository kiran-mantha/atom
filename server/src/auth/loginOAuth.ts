import crypto from 'node:crypto';

const LOGIN_SCOPES = 'openid email profile';
const STATE_TTL_MS = 10 * 60_000;

/** An authorization failure that the HTTP layer reports as 403 (no redirect). */
export class LoginDeniedError extends Error {
  readonly status: number;

  constructor(message: string, status = 403) {
    super(message);
    this.name = 'LoginDeniedError';
    this.status = status;
  }
}

interface TokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface UserInfoResponse {
  email?: string;
  email_verified?: boolean | string;
  error?: string;
  error_description?: string;
}

/**
 * Google OAuth used strictly for login. Unlike GoogleOAuthManager (the
 * Gmail/Calendar connector), this never persists Google tokens or talks to the
 * database; it only proves the identity used to sign an Atom session.
 */
export class GoogleLoginOAuthManager {
  private readonly pendingStates = new Map<string, number>();

  private getClientId(): string {
    return process.env.GOOGLE_CLIENT_ID?.trim() ?? '';
  }

  private getClientSecret(): string {
    return process.env.GOOGLE_CLIENT_SECRET?.trim() ?? '';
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

  getRedirectUri(): string {
    return (
      process.env.AUTH_REDIRECT_URI?.trim() ||
      'http://localhost:8787/api/auth/google/callback'
    );
  }

  createAuthUrl(): string {
    if (!this.isConfigured()) {
      throw new Error(
        'GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are not set in .env.'
      );
    }
    const state = crypto.randomBytes(16).toString('hex');
    this.pendingStates.set(state, Date.now() + STATE_TTL_MS);

    const params = new URLSearchParams({
      client_id: this.getClientId(),
      redirect_uri: this.getRedirectUri(),
      response_type: 'code',
      scope: LOGIN_SCOPES,
      access_type: 'online',
      prompt: 'select_account',
      state
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  /** Empty allowlist means nobody may log in (fail closed). */
  static getAllowedEmails(): string[] {
    return (process.env.ALLOWED_USER_EMAILS ?? '')
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
  }

  isEmailAllowed(email: string): boolean {
    const normalized = email.trim().toLowerCase();
    return GoogleLoginOAuthManager.getAllowedEmails().includes(normalized);
  }

  async handleCallback(code: string, state: string): Promise<{ email: string }> {
    const expiry = this.pendingStates.get(state);
    this.pendingStates.delete(state);
    if (!expiry || Date.now() > expiry) {
      throw new Error('Invalid or expired OAuth state. Please try signing in again.');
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
    const tokenData = (await tokenRes.json()) as TokenResponse;
    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(
        tokenData.error_description || tokenData.error || 'Token exchange failed'
      );
    }

    const userRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const user = (await userRes.json()) as UserInfoResponse;
    if (!userRes.ok || !user.email) {
      throw new Error(
        user.error_description || user.error || 'Failed to fetch Google account identity'
      );
    }
    if (user.email_verified !== true && user.email_verified !== 'true') {
      throw new LoginDeniedError('Google account email is not verified');
    }

    const email = user.email.trim().toLowerCase();
    if (!this.isEmailAllowed(email)) {
      throw new LoginDeniedError('Email is not in the allowlist');
    }
    return { email };
  }
}
