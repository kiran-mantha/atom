import { useCallback, useEffect, useRef, useState } from 'react';

function floatTo16BitPcmBase64(input: Float32Array, sourceRate: number, targetRate = 16000): string {
  const ratio = sourceRate / targetRate;
  const newLen = Math.max(1, Math.floor(input.length / ratio));
  const buffer = new ArrayBuffer(newLen * 2);
  const view = new DataView(buffer);

  for (let i = 0; i < newLen; i++) {
    const idx = Math.min(input.length - 1, Math.floor(i * ratio));
    const sample = Math.max(-1, Math.min(1, input[idx]));
    view.setInt16(i * 2, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64Pcm16ToFloat32(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const out = new Float32Array(bytes.byteLength / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = view.getInt16(i * 2, true) / 0x8000;
  }
  return out;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: { results: ArrayLike<{ 0: { transcript: string }; isFinal: boolean }> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

/**
 * Mobile audio pipeline: 16 kHz PCM mic capture, 24 kHz PCM playback with
 * barge-in interruption and a local Web Speech interim preview. Mirrors the
 * desktop HUD pipeline so both clients share identical Gemini Live behaviour.
 */
export function useAudioPipeline(onAudioChunk: (pcmBase64: string, sampleRate: number) => void) {
  const [micActive, setMicActive] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [interimSpeech, setInterimSpeech] = useState('');
  const [level, setLevel] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);

  const micMutedRef = useRef(false);
  const speakerMutedRef = useRef(false);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const micActiveRef = useRef(false);

  const playbackCtxRef = useRef<AudioContext | null>(null);
  const nextPlayTimeRef = useRef(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  // While Atom is speaking, the mic must not stream speaker audio back to
  // Gemini (acoustic echo cancellation alone is not reliable on all devices).
  const playbackUntilRef = useRef(0);
  const ECHO_TAIL_MS = 350;

  const interruptPlayback = useCallback(() => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // ignore stopped source
      }
    }
    activeSourcesRef.current.clear();
    playbackUntilRef.current = 0;
    setInterimSpeech('');
    if (playbackCtxRef.current) {
      nextPlayTimeRef.current = playbackCtxRef.current.currentTime;
    }
  }, []);

  const toggleMicMute = useCallback(() => {
    setMicMuted((prev) => {
      const next = !prev;
      micMutedRef.current = next;
      if (next) setLevel(0);
      return next;
    });
  }, []);

  const toggleSpeakerMute = useCallback(() => {
    setSpeakerMuted((prev) => {
      const next = !prev;
      speakerMutedRef.current = next;
      if (next) interruptPlayback();
      return next;
    });
  }, [interruptPlayback]);

  const playPcmChunk = useCallback((pcmBase64: string, sampleRate = 24000) => {
    if (speakerMutedRef.current) return;
    if (!playbackCtxRef.current) {
      playbackCtxRef.current = new AudioContext({ sampleRate });
      nextPlayTimeRef.current = playbackCtxRef.current.currentTime;
    }
    const ctx = playbackCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const samples = base64Pcm16ToFloat32(pcmBase64);
    let peak = 0;
    for (let i = 0; i < samples.length; i += 4) {
      const a = Math.abs(samples[i]);
      if (a > peak) peak = a;
    }
    const chunkLevel = Math.min(1, peak * 2);

    const audioBuffer = ctx.createBuffer(1, samples.length, sampleRate);
    audioBuffer.getChannelData(0).set(samples);

    const src = ctx.createBufferSource();
    src.buffer = audioBuffer;
    src.connect(ctx.destination);

    const startAt = Math.max(ctx.currentTime, nextPlayTimeRef.current);
    nextPlayTimeRef.current = startAt + audioBuffer.duration;
    const delayMs = Math.max(0, (startAt - ctx.currentTime) * 1000);
    const endsAtMs =
      performance.now() + delayMs + audioBuffer.duration * 1000;
    const wasPlaying = performance.now() < playbackUntilRef.current;
    playbackUntilRef.current = Math.max(playbackUntilRef.current, endsAtMs + ECHO_TAIL_MS);
    if (!wasPlaying) setInterimSpeech('');
    activeSourcesRef.current.add(src);
    if (delayMs < 40) {
      setLevel(chunkLevel);
    } else {
      window.setTimeout(() => {
        if (activeSourcesRef.current.has(src)) setLevel(chunkLevel);
      }, delayMs);
    }
    src.onended = () => {
      activeSourcesRef.current.delete(src);
      if (activeSourcesRef.current.size === 0) {
        setLevel(0);
      }
    };
    src.start(startAt);
  }, []);

  const startLocalPreviewSpeech = useCallback(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) return;

    try {
      const rec = new Rec();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = 'en-US';
      rec.onresult = (ev) => {
        // Do not transcribe Atom's own speech played through the speakers.
        if (micMutedRef.current || performance.now() < playbackUntilRef.current) return;
        const idx = ev.results.length - 1;
        if (idx >= 0) {
          const txt = ev.results[idx][0]?.transcript?.trim() ?? '';
          setInterimSpeech(txt);
        }
      };
      rec.onerror = () => {
        // Ignore browser ASR errors; Gemini Live audio still streams
      };
      rec.onend = () => {
        if (micActiveRef.current) {
          try {
            rec.start();
          } catch {
            // ignore restart race
          }
        }
      };
      rec.start();
      recognitionRef.current = rec;
    } catch {
      // Optional preview only
    }
  }, []);

  const stopMic = useCallback(() => {
    micActiveRef.current = false;
    if (recognitionRef.current) {
      recognitionRef.current.onresult = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onend = null;
      try {
        recognitionRef.current.abort?.();
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
      sourceRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (captureCtxRef.current) {
      void captureCtxRef.current.close();
      captureCtxRef.current = null;
    }
    setMicActive(false);
    setMicMuted(false);
    micMutedRef.current = false;
    setInterimSpeech('');
    setLevel(0);
  }, []);

  const startMic = useCallback(async (): Promise<boolean> => {
    stopMic();
    setMicError(null);
    setMicMuted(false);
    micMutedRef.current = false;
    setInterimSpeech('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      // 2048 samples (~42ms @ 48kHz) keeps streaming latency snappy
      const processor = ctx.createScriptProcessor(2048, 1, 1);

      processor.onaudioprocess = (e) => {
        if (micMutedRef.current) return;
        const channel = e.inputBuffer.getChannelData(0);
        const echoGated = performance.now() < playbackUntilRef.current;
        if (!echoGated) {
          let peak = 0;
          for (let i = 0; i < channel.length; i += 8) {
            const abs = Math.abs(channel[i]);
            if (abs > peak) peak = abs;
          }
          setLevel(Math.min(1, peak * 2));
        }
        // Send silence during playback (+ echo tail) so the Live session stays
        // fed but cannot hear Atom's own voice. The barge-in button still
        // interrupts playback and immediately reopens the mic.
        const outgoing = echoGated ? new Float32Array(channel.length) : channel;
        const base64 = floatTo16BitPcmBase64(outgoing, ctx.sampleRate, 16000);
        onAudioChunk(base64, 16000);
      };

      const silentGain = ctx.createGain();
      silentGain.gain.value = 0;

      source.connect(processor);
      processor.connect(silentGain);
      silentGain.connect(ctx.destination);

      streamRef.current = stream;
      sourceRef.current = source;
      captureCtxRef.current = ctx;
      processorRef.current = processor;
      micActiveRef.current = true;
      setMicActive(true);
      startLocalPreviewSpeech();
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Microphone access denied';
      setMicError(msg);
      micActiveRef.current = false;
      setMicActive(false);
      return false;
    }
  }, [onAudioChunk, startLocalPreviewSpeech, stopMic]);

  useEffect(() => {
    return () => {
      stopMic();
      interruptPlayback();
    };
  }, [stopMic, interruptPlayback]);

  return {
    micActive,
    micMuted,
    speakerMuted,
    interimSpeech,
    setInterimSpeech,
    level,
    micError,
    startMic,
    stopMic,
    toggleMicMute,
    toggleSpeakerMute,
    playPcmChunk,
    interruptPlayback
  };
}
