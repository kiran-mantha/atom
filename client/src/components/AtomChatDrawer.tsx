import { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Cpu,
  Hand,
  Maximize2,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import type { AtomState, TranscriptChunk } from '@atom/shared';

interface Props {
  open: boolean;
  atomState: AtomState;
  mode: 'live' | 'text';
  micActive: boolean;
  micMuted: boolean;
  speakerMuted: boolean;
  interimSpeech: string;
  transcripts: TranscriptChunk[];
  activeContextLabel: string;
  onStartVoice: () => void;
  onStopVoice: () => void;
  onExpandVoiceOverlay?: () => void;
  onToggleMicMute: () => void;
  onToggleSpeakerMute: () => void;
  onBargeIn: () => void;
  onSendText: (text: string) => void;
  onClose: () => void;
}

const QUICK_PROMPTS = [
  {
    label: '30 min focus block',
    prompt: 'Propose a 30 min focus block tomorrow at 11 AM'
  }
] as const;

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function renderInlineMarkdown(line: string) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} style={{ fontWeight: 600, color: 'var(--on-surface)' }}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            padding: '1px 4px',
            borderRadius: 4,
            background: 'var(--surface-lowest)',
            color: 'var(--primary)'
          }}
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function renderMessageContent(text: string) {
  const lines = text.split(/\r?\n/);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={idx} style={{ height: 4 }} />;

        const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
          return (
            <strong key={idx} style={{ fontWeight: 600, color: 'var(--primary)' }}>
              {renderInlineMarkdown(headingMatch[1])}
            </strong>
          );
        }

        const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={idx} style={{ display: 'flex', gap: 8, paddingLeft: 2 }}>
              <span style={{ color: 'var(--secondary)' }}>•</span>
              <span style={{ flex: 1 }}>{renderInlineMarkdown(bulletMatch[1])}</span>
            </div>
          );
        }

        return <div key={idx}>{renderInlineMarkdown(line)}</div>;
      })}
    </div>
  );
}

export function AtomChatDrawer({
  open,
  atomState,
  mode,
  micActive,
  micMuted,
  speakerMuted,
  interimSpeech,
  transcripts,
  activeContextLabel,
  onStartVoice,
  onStopVoice,
  onExpandVoiceOverlay,
  onToggleMicMute,
  onToggleSpeakerMute,
  onBargeIn,
  onSendText,
  onClose
}: Props) {
  const [input, setInput] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const feedRef = useRef<HTMLDivElement | null>(null);

  const inVoiceMode = mode === 'live' && micActive;

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [transcripts, open, interimSpeech]);

  useEffect(() => {
    if (!inVoiceMode) {
      setElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [inVoiceMode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onSendText(input.trim());
    setInput('');
  };

  const latestChunk = transcripts[transcripts.length - 1];
  const voiceCaption = micMuted
    ? 'Microphone muted.'
    : interimSpeech
      ? `YOU: ${interimSpeech}`
      : latestChunk && latestChunk.phase !== 'final'
        ? `${latestChunk.role === 'user' ? 'YOU' : 'ATOM'}: ${latestChunk.text}`
        : atomState === 'speaking'
          ? 'Atom is speaking...'
          : 'Listening. Ask anything.';

  return (
    <aside
      aria-label="Atom Command Stream"
      className={`chat-drawer ${open ? '' : 'closed'}`}
    >
      <header className="chat-drawer-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Cpu size={18} color="var(--primary)" />
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 15,
                fontWeight: 600,
                color: 'var(--on-surface)'
              }}
            >
              Atom Command Stream
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: 'var(--on-surface-variant)'
              }}
            >
              RIGHT DOCK · LIVE CONTEXT
            </span>
          </div>
        </div>
        <button
          type="button"
          className="chat-close-btn"
          aria-label="Close chat drawer"
          title="Close chat drawer (Esc)"
          onClick={onClose}
        >
          <X size={16} />
        </button>
      </header>

      <div ref={feedRef} className="chat-messages">
        {transcripts.length === 0 && !interimSpeech ? (
          <div className="chat-bubble assistant">
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  color: 'var(--primary)'
                }}
              >
                ATOM
              </span>
              <span
                className="tabular-nums"
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  color: 'var(--on-surface-variant)'
                }}
              >
                READY
              </span>
            </div>
            <p style={{ margin: 0, fontSize: 16, lineHeight: '23px', color: 'var(--on-surface)' }}>
              Systems linked. Click any card item on the deck to bind context, or command me
              directly below.
            </p>
          </div>
        ) : (
          <>
            {transcripts.map((t) => {
              const isUser = t.role === 'user';
              const time = new Date(t.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit'
              });
              return (
                <div key={t.id} className={`chat-bubble ${isUser ? 'user' : 'assistant'}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: isUser ? 'var(--secondary)' : 'var(--primary)'
                      }}
                    >
                      {isUser ? 'YOU' : 'ATOM'}
                    </span>
                    <span
                      className="tabular-nums"
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 11,
                        color: 'var(--on-surface-variant)'
                      }}
                    >
                      {time}
                    </span>
                  </div>
                  <div
                    style={{
                      margin: 0,
                      fontSize: 16,
                      lineHeight: '23px',
                      color: 'var(--on-surface)',
                      opacity: t.phase === 'final' ? 1 : 0.85
                    }}
                  >
                    {renderMessageContent(t.text)}
                  </div>
                </div>
              );
            })}
            {interimSpeech && (
              <div className="chat-bubble user" style={{ opacity: 0.78, borderStyle: 'dashed' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 11,
                      color: 'var(--secondary)'
                    }}
                  >
                    YOU · LIVE
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: 16, lineHeight: '23px', color: 'var(--on-surface)' }}>
                  {interimSpeech}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer: Default Text Composer OR Antigravity-Style Voice Mode Panel */}
      <footer className="chat-composer">
        {!inVoiceMode ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 11,
                  color: 'var(--on-surface-variant)',
                  textTransform: 'uppercase'
                }}
              >
                CONTEXT
              </span>
              <span className="context-pill" style={{ maxWidth: 230 }}>
                {activeContextLabel}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  className="hud-btn"
                  style={{ padding: '5px 9px', fontSize: 12 }}
                  onClick={() => setInput(q.prompt)}
                >
                  <Clock size={13} color="var(--secondary)" />
                  <span>{q.label}</span>
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                className="hud-input"
                placeholder="Command Atom (e.g. 'Add buy coffee')..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
              />
              <button
                type="submit"
                className="round-action-btn primary"
                aria-label="Send command"
                title="Send"
              >
                <Send size={15} />
              </button>
              <button
                type="button"
                className="round-action-btn voice-trigger"
                aria-label="Start Live Voice mode"
                title="Start Live Voice mode"
                onClick={onStartVoice}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <rect x="6" y="9" width="2.2" height="6" rx="1.1" fill="currentColor" />
                  <rect x="10.2" y="6" width="2.2" height="12" rx="1.1" fill="currentColor" />
                  <rect x="14.4" y="10" width="2.2" height="5" rx="1.1" fill="currentColor" />
                  <path
                    d="M18.5 3.5L19.3 5.7L21.5 6.5L19.3 7.3L18.5 9.5L17.7 7.3L15.5 6.5L17.7 5.7L18.5 3.5Z"
                    fill="currentColor"
                  />
                </svg>
              </button>
            </form>
          </div>
        ) : (
          <div className="voice-mode-panel">
            <div className="voice-mode-topbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 3 }} aria-hidden="true">
                  <span className="voice-dot" />
                  <span className="voice-dot" />
                  <span className="voice-dot" />
                </div>
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: 15,
                    fontWeight: 600,
                    color: 'var(--on-surface)'
                  }}
                >
                  Atom
                </span>
                <span
                  className="tabular-nums"
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: 11,
                    color: 'var(--on-surface-variant)'
                  }}
                >
                  {formatTimer(elapsedSec)}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  aria-pressed={micMuted}
                  aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                  title={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                  className={`voice-circle-btn ${micMuted ? 'muted' : ''}`}
                  onClick={onToggleMicMute}
                >
                  {micMuted ? <MicOff size={14} /> : <Mic size={14} />}
                </button>
                <button
                  type="button"
                  aria-pressed={speakerMuted}
                  aria-label={speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
                  title={speakerMuted ? 'Unmute speaker' : 'Mute speaker'}
                  className={`voice-circle-btn ${speakerMuted ? 'muted' : ''}`}
                  onClick={onToggleSpeakerMute}
                >
                  {speakerMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
                {atomState === 'speaking' && (
                  <button
                    type="button"
                    className="voice-pill-btn"
                    title="Interrupt Atom"
                    onClick={onBargeIn}
                  >
                    <Hand size={13} />
                  </button>
                )}
                {onExpandVoiceOverlay && (
                  <button
                    type="button"
                    className="voice-circle-btn"
                    aria-label="Expand to Voice Overlay"
                    title="Expand to Voice Overlay"
                    onClick={onExpandVoiceOverlay}
                  >
                    <Maximize2 size={13} />
                  </button>
                )}
                <button
                  type="button"
                  className="voice-end-btn"
                  onClick={onStopVoice}
                >
                  <X size={14} />
                  <span>End</span>
                </button>
              </div>
            </div>

            <div className="voice-mode-body">
              <p
                style={{
                  margin: 0,
                  fontSize: 16,
                  lineHeight: '24px',
                  color: 'var(--on-surface-variant)'
                }}
              >
                {voiceCaption}
              </p>
            </div>
          </div>
        )}
      </footer>
    </aside>
  );
}
