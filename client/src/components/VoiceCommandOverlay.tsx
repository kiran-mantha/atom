import { useEffect, useRef, useState } from 'react';
import {
  Keyboard,
  Mic,
  MicOff,
  ShieldCheck,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import type { AtomState, PendingProposal, TranscriptChunk } from '@atom/shared';

interface Props {
  open: boolean;
  showTextInput: boolean;
  atomState: AtomState;
  micActive: boolean;
  speakerMuted: boolean;
  interimSpeech: string;
  transcripts: TranscriptChunk[];
  pendingProposal?: PendingProposal;
  onToggleTextInput: () => void;
  onSendText: (text: string) => void;
  onToggleMic: () => void;
  onToggleSpeakerMute: () => void;
  onBargeIn: () => void;
  onEndSession: () => void;
  onDecideProposal: (proposalId: string, decision: 'APPROVE' | 'REJECT') => void;
}

function formatMmSs(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function VoiceCommandOverlay({
  open,
  showTextInput,
  atomState,
  micActive,
  speakerMuted,
  interimSpeech,
  transcripts,
  pendingProposal,
  onToggleTextInput,
  onSendText,
  onToggleMic,
  onToggleSpeakerMute,
  onBargeIn,
  onEndSession,
  onDecideProposal
}: Props) {
  const [elapsedSec, setElapsedSec] = useState(0);
  const [draftText, setDraftText] = useState('');
  const coreCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const feedRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<AtomState>(atomState);
  stateRef.current = atomState;

  useEffect(() => {
    if (!open) {
      setElapsedSec(0);
      setDraftText('');
      return;
    }
    const timer = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(timer);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onEndSession();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onEndSession]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [transcripts, interimSpeech, pendingProposal, open, showTextInput]);

  // Levitating Atomic Energy Core Canvas
  useEffect(() => {
    if (!open) return;
    const canvas = coreCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const coreParticles = Array.from({ length: 230 }, () => {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.pow(Math.random(), 0.7) * 116;
      const isAmber = dist < 58 || Math.random() < 0.42;
      return {
        angle,
        dist,
        speed: (0.003 + Math.random() * 0.008) * (Math.random() > 0.5 ? 1 : -1),
        size: isAmber ? Math.random() * 2.5 + 0.9 : Math.random() * 2.0 + 0.7,
        isAmber,
        phase: Math.random() * Math.PI * 2
      };
    });

    const bokehMotes = Array.from({ length: 40 }, () => ({
      x: Math.random() * 560,
      y: Math.random() * 560,
      r: Math.random() * 7 + 2.5,
      isAmber: Math.random() > 0.55,
      alpha: Math.random() * 0.25 + 0.08,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3
    }));

    let t = 0;
    let rafId = 0;

    const renderCore = () => {
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const cur = stateRef.current;
      ctx.clearRect(0, 0, w, h);

      if (!prefersReduced) {
        t += cur === 'speaking' ? 0.055 : cur === 'thinking' ? 0.045 : 0.025;
      }

      const pulse =
        cur === 'speaking'
          ? 1 + Math.sin(t * 2.4) * 0.08 + Math.sin(t * 5.1) * 0.03
          : cur === 'listening'
            ? 1 + Math.sin(t * 1.3) * 0.04
            : 1 + Math.sin(t * 1.8) * 0.02;

      const outerGlow = ctx.createRadialGradient(cx, cy, 24, cx, cy, 232 * pulse);
      outerGlow.addColorStop(
        0,
        cur === 'awaiting_approval'
          ? 'rgba(255, 184, 110, 0.35)'
          : 'rgba(137, 206, 255, 0.28)'
      );
      outerGlow.addColorStop(0.45, 'rgba(14, 165, 233, 0.12)');
      outerGlow.addColorStop(1, 'rgba(10, 14, 22, 0)');
      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 232 * pulse, 0, Math.PI * 2);
      ctx.fill();

      const innerGlow = ctx.createRadialGradient(cx, cy, 3, cx, cy, 92 * pulse);
      innerGlow.addColorStop(0, 'rgba(255, 232, 165, 0.95)');
      innerGlow.addColorStop(0.4, 'rgba(255, 184, 110, 0.65)');
      innerGlow.addColorStop(0.75, 'rgba(222, 135, 18, 0.22)');
      innerGlow.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = innerGlow;
      ctx.beginPath();
      ctx.arc(cx, cy, 92 * pulse, 0, Math.PI * 2);
      ctx.fill();

      for (const m of bokehMotes) {
        if (!prefersReduced) {
          m.x = (m.x + m.vx + w) % w;
          m.y = (m.y + m.vy + h) % h;
        }
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.isAmber
          ? `rgba(255, 184, 110, ${m.alpha})`
          : `rgba(137, 206, 255, ${m.alpha})`;
        ctx.fill();
      }

      for (const p of coreParticles) {
        if (!prefersReduced) {
          const mult = cur === 'thinking' ? 1.8 : cur === 'speaking' ? 1.35 : 0.85;
          p.angle += p.speed * mult;
        }
        const r = p.dist * pulse + Math.sin(t + p.phase) * 3;
        const px = cx + Math.cos(p.angle) * r;
        const py = cy + Math.sin(p.angle) * r * 0.92;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.isAmber
          ? 'rgba(255, 205, 130, 0.88)'
          : 'rgba(137, 206, 255, 0.82)';
        ctx.fill();
      }

      if (cur === 'listening') {
        const ripple = ((t * 24) % 70) + 95;
        const rippleAlpha = Math.max(0, 1 - (ripple - 95) / 70) * 0.45;
        ctx.beginPath();
        ctx.arc(cx, cy, ripple, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(79, 219, 200, ${rippleAlpha.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(renderCore);
      }
    };

    renderCore();
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [open]);

  if (!open) return null;

  const stateLabel =
    atomState === 'speaking'
      ? 'SPEAKING'
      : atomState === 'thinking'
        ? 'THINKING'
        : atomState === 'awaiting_approval'
          ? 'AWAITING APPROVAL'
          : micActive
            ? 'LISTENING'
            : 'MIC OFF';

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draftText.trim();
    if (!clean) return;
    onSendText(clean);
    setDraftText('');
  };

  return (
    <div className="voice-overlay-backdrop" role="dialog" aria-label="Atom Voice Command Overlay">
      {/* Top-Left: Session Timer */}
      <div className="voice-overlay-timer bevel-glass-hud tabular-nums">
        {formatMmSs(elapsedSec)}
      </div>

      {/* Top-Center: Dynamic Atom State Pill */}
      <button
        type="button"
        className="voice-overlay-state space-status-pill"
        title={atomState === 'speaking' ? 'Click to interrupt Atom' : 'Session active'}
        onClick={() => {
          if (atomState === 'speaking') onBargeIn();
        }}
      >
        <span className="space-status-dot" />
        <span>{stateLabel}</span>
      </button>

      {/* Top-Right: Vertical Stack of Translucent Space Controls */}
      <aside className="voice-overlay-controls" aria-label="Voice session controls">
        <button
          type="button"
          className="space-control-pill"
          aria-pressed={!micActive}
          aria-label={micActive ? 'Turn Mic Off' : 'Turn Mic On'}
          title={micActive ? 'Turn Mic Off' : 'Turn Mic On'}
          onClick={onToggleMic}
          style={{ color: micActive ? 'var(--primary)' : 'var(--error)' }}
        >
          {micActive ? <Mic size={17} /> : <MicOff size={17} />}
        </button>

        <button
          type="button"
          className="space-control-pill"
          aria-pressed={!speakerMuted}
          aria-label={speakerMuted ? 'Unmute Audio' : 'Mute Audio'}
          title={speakerMuted ? 'Unmute Audio' : 'Mute Audio'}
          onClick={onToggleSpeakerMute}
          style={{ color: speakerMuted ? 'var(--outline)' : 'var(--secondary)' }}
        >
          {speakerMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>

        {/* Keyboard Input Toggle (only toggles text input field below conversation) */}
        <button
          type="button"
          className="space-control-pill"
          aria-pressed={showTextInput}
          aria-label={showTextInput ? 'Hide Text Input' : 'Show Text Input'}
          title={showTextInput ? 'Hide Text Input' : 'Type in Chat'}
          onClick={onToggleTextInput}
          style={{ color: showTextInput ? 'var(--secondary)' : 'var(--on-surface-variant)' }}
        >
          <Keyboard size={17} />
        </button>

        <button
          type="button"
          className="space-control-pill-danger"
          aria-label="End Voice Session"
          title="End Session (Esc)"
          onClick={onEndSession}
        >
          <X size={17} />
        </button>
      </aside>

      {/* Upper-Middle: Levitating Atomic Energy Core + SVG Orbital Rings */}
      <div className="atom-core-anchor" aria-hidden="true">
        <div className="core-levitate atom-core-stage">
          <canvas ref={coreCanvasRef} width={560} height={560} style={{ width: '100%', height: '100%' }} />
          <svg
            viewBox="0 0 360 360"
            fill="none"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
          >
            <g className="ring-orbit-a">
              <ellipse
                cx="180"
                cy="180"
                rx="142"
                ry="56"
                transform="rotate(-24 180 180)"
                stroke="#89CEFF"
                strokeWidth="1.35"
                strokeOpacity="0.7"
              />
              <ellipse
                cx="180"
                cy="180"
                rx="142"
                ry="56"
                transform="rotate(36 180 180)"
                stroke="#4FDBC8"
                strokeWidth="1.15"
                strokeOpacity="0.55"
              />
            </g>
            <g className="ring-orbit-b">
              <ellipse
                cx="180"
                cy="180"
                rx="134"
                ry="52"
                transform="rotate(86 180 180)"
                stroke="#89CEFF"
                strokeWidth="1.35"
                strokeOpacity="0.6"
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Centered Scrollable Chat Zone with Top Fade Mask + Optional Text Input */}
      <main className="voice-overlay-feed-wrap">
        <div ref={feedRef} className="voice-overlay-feed chat-fade-mask">
          {transcripts.length === 0 && !interimSpeech && (
            <div style={{ textAlign: 'left', maxWidth: '88%' }}>
              <p
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-display)',
                  fontSize: 19,
                  fontWeight: 600,
                  color: 'var(--on-surface)'
                }}
              >
                {micActive
                  ? 'Listening, Sir. How may I assist you?'
                  : 'Microphone is off, Sir. Type your command below or re-enable the mic.'}
              </p>
            </div>
          )}

          {transcripts.slice(-10).map((t) => {
            const isUser = t.role === 'user';
            return (
              <div
                key={t.id}
                style={{
                  marginLeft: isUser ? 'auto' : undefined,
                  marginRight: !isUser ? 'auto' : undefined,
                  maxWidth: isUser ? '82%' : '88%',
                  textAlign: isUser ? 'right' : 'left'
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontFamily: isUser ? 'var(--font-body)' : 'var(--font-display)',
                    fontSize: isUser ? 17 : 19,
                    fontWeight: isUser ? 400 : 500,
                    lineHeight: '26px',
                    color: isUser ? 'var(--on-surface-variant)' : 'var(--on-surface)',
                    opacity: t.phase === 'final' ? 1 : 0.85
                  }}
                >
                  {isUser ? `"${t.text}"` : t.text}
                </p>
              </div>
            );
          })}

          {interimSpeech && (
            <div style={{ marginLeft: 'auto', maxWidth: '82%', textAlign: 'right' }}>
              <p
                style={{
                  margin: 0,
                  fontSize: 17,
                  lineHeight: '25px',
                  color: 'var(--secondary)',
                  opacity: 0.88
                }}
              >
                "{interimSpeech}..."
              </p>
            </div>
          )}

          {pendingProposal && (
            <div className="bevel-glass-hud voice-overlay-approval">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={16} color="var(--tertiary)" />
                <span style={{ fontSize: 15, color: 'var(--on-surface)' }}>
                  {pendingProposal.actionLabel}: {pendingProposal.summary}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  className="hud-btn primary"
                  style={{ padding: '5px 14px' }}
                  onClick={() => onDecideProposal(pendingProposal.proposalId, 'APPROVE')}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="hud-btn danger"
                  style={{ padding: '5px 14px' }}
                  onClick={() => onDecideProposal(pendingProposal.proposalId, 'REJECT')}
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}
        </div>

        {showTextInput && (
          <form onSubmit={handleSubmitText} style={{ marginTop: 10 }}>
            <input
              autoFocus
              className="hud-input bevel-glass-hud"
              style={{ width: '100%', padding: '11px 16px', fontSize: 16 }}
              placeholder="Type a command and press Enter..."
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
            />
          </form>
        )}
      </main>
    </div>
  );
}
