import { LogIn, ShieldAlert, X } from 'lucide-react';

interface Props {
  error?: string;
  onSignIn: () => void;
  onClearError: () => void;
}

export function AuthGate({ error, onSignIn, onClearError }: Props) {
  return (
    <div className="auth-gate">
      <section className="auth-gate-panel bevel-glass-hud" aria-labelledby="auth-gate-title">
        <div className="auth-gate-badges">
          <span className="badge cyan">SECURE ACCESS</span>
          <span className="badge">ATOM // COMMAND</span>
        </div>

        <div className="auth-gate-brand">
          <div className="brand-icon-box">
            <img src="/atom.svg" alt="" className="brand-icon" width={24} height={24} />
          </div>
          <div className="auth-gate-brand-text">
            <h1 id="auth-gate-title" className="brand-title auth-gate-title">
              ATOM
            </h1>
            <span className="brand-sub">Spatial Gemini Command Center</span>
          </div>
        </div>

        <p className="auth-gate-copy">
          Sign in with your allowlisted Google account to continue.
        </p>

        {error && (
          <div className="auth-gate-error" role="alert">
            <ShieldAlert size={16} aria-hidden="true" />
            <span>{error}</span>
            <button
              type="button"
              className="hud-btn icon-sm"
              aria-label="Dismiss error"
              onClick={onClearError}
            >
              <X size={14} aria-hidden="true" />
            </button>
          </div>
        )}

        <button type="button" className="hud-btn primary auth-gate-signin" onClick={onSignIn}>
          <LogIn size={16} aria-hidden="true" />
          <span>Sign in with Google</span>
        </button>

        <p className="auth-gate-note">
          Access is restricted to allowlisted Google accounts.
        </p>
      </section>
    </div>
  );
}
