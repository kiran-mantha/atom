import { useEffect, useRef } from 'react';
import { getTheme, type ThemeId } from '../lib/themes';

type VizMode = 'ribbon' | 'prism-ribbon' | 'bars' | 'brutalist-bars' | 'swiss-bars' | 'phosphor-spectrum' | 'ink-wave' | 'ink-ripples' | 'm3-blob' | 'oscilloscope' | 'dot-matrix' | 'cockpit-wave' | 'synth-wave' | 'cyber-wave';

function getVizMode(themeId: ThemeId): VizMode {
  switch (themeId) {
    case 'orbital':
      return 'ribbon';
    case 'nothing':
      return 'dot-matrix';
    case 'cockpit':
      return 'cockpit-wave';
    case 'synth':
      return 'synth-wave';
    case 'cyberpunk':
      return 'cyber-wave';
    case 'utility':
      return 'bars';
    case 'brutalist':
      return 'brutalist-bars';
    case 'terminal':
      return 'phosphor-spectrum';
    case 'swiss':
      return 'swiss-bars';
    case 'eink':
      return 'ink-ripples';
    case 'material':
      return 'm3-blob';
    case 'spatial':
      return 'prism-ribbon';
    default:
      return 'ink-wave';
  }
}

interface Ribbon {
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  lw: number;
}

const RIBBONS: Ribbon[] = [
  { amp: 46, freq: 1.5, speed: 1.4, phase: 0.2, lw: 3.0 },
  { amp: 38, freq: 2.1, speed: -1.7, phase: 1.8, lw: 2.6 },
  { amp: 52, freq: 1.2, speed: 1.1, phase: 3.4, lw: 3.0 },
  { amp: 28, freq: 2.7, speed: 2.1, phase: 4.9, lw: 2.4 }
];

/** Theme-matched live audio visualizer (ribbons, hardware bars, ink waves, or oscilloscope). */
export function RibbonCanvas({
  energy,
  active,
  themeId
}: {
  energy: number;
  active: boolean;
  themeId?: ThemeId;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const energyRef = useRef(energy);
  energyRef.current = energy;
  const activeTheme = getTheme(themeId);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = getTheme(themeId);
    const viz = getVizMode(theme.id);
    const isLight = theme.scheme === 'light';
    const bgColor =
      theme.id === 'synth'
        ? '#1D1D1B'
        : theme.id === 'orbital'
          ? '#000000'
          : theme.bgSolid;

    const primary = theme.colors.primary;
    const secondary = theme.colors.secondary;
    const tertiary = theme.colors.tertiary;
    const onSurface = theme.colors.onSurface;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 360;
      height = canvas.clientHeight || 200;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    let time = 1.25;
    let current = active ? 0.6 : 0.12;
    let raf = 0;

    const horizontalGradient = (stops: string[]) => {
      const grad = ctx.createLinearGradient(0, 0, width, 0);
      const last = stops.length - 1;
      stops.forEach((color, index) => grad.addColorStop(index / last, color));
      return grad;
    };

    const strokeRibbon = (ribbon: Ribbon, centerY: number, level: number, steps: number) => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const nx = i / steps;
        const x = nx * width;
        const envelope = Math.pow(Math.sin(nx * Math.PI), 1.85);
        const wave1 = Math.sin(nx * Math.PI * 2 * ribbon.freq - time * ribbon.speed + ribbon.phase);
        const wave2 = Math.cos(
          nx * Math.PI * 2 * (ribbon.freq * 0.65) + time * (ribbon.speed * 0.8) - ribbon.phase
        );
        const y = centerY + (wave1 * 0.72 + wave2 * 0.28) * ribbon.amp * envelope * level;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    };

    const draw = () => {
      const target = energyRef.current;
      current += (target - current) * 0.08;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.filter = 'none';
      if (
        viz === 'dot-matrix' ||
        viz === 'm3-blob' ||
        viz === 'brutalist-bars' ||
        viz === 'swiss-bars' ||
        viz === 'prism-ribbon' ||
        viz === 'phosphor-spectrum' ||
        viz === 'cockpit-wave' ||
        viz === 'cyber-wave'
      ) {
        ctx.clearRect(0, 0, width, height);
      } else {
        ctx.fillStyle = bgColor;
        ctx.fillRect(0, 0, width, height);
      }

      const centerY = height * 0.5;
      const pitchMod = 0.82 + 0.18 * Math.sin(time * 2.3);
      const level = current * pitchMod;

      if (viz === 'ribbon') {
        const gradSets =
          theme.id === 'spatial'
            ? [
                ['#7E22CE', '#C084FC', '#F472B6', '#C084FC', '#7E22CE'],
                ['#C084FC', '#F472B6', '#FBBF24', '#F472B6', '#7E22CE'],
                ['#9333EA', '#E9D5FF', '#FFFFFF', '#F9A8D4', '#9333EA'],
                ['#F472B6', '#FDE68A', '#FFFFFF', '#C084FC', '#7E22CE']
              ]
            : [
                ['#1D4ED8', '#38BDF8', '#A855F7', '#38BDF8', '#1D4ED8'],
                ['#0EA5E9', '#89CEFF', '#EC4899', '#F59E0B', '#1D4ED8'],
                ['#1D4ED8', '#7DD3FC', '#FFFFFF', '#C084FC', '#1D4ED8'],
                ['#38BDF8', '#FDE68A', '#FFFFFF', '#38BDF8', '#1D4ED8']
              ];

        ctx.globalCompositeOperation = 'lighter';
        ctx.filter = 'blur(14px)';
        RIBBONS.forEach((ribbon, index) => {
          strokeRibbon(ribbon, centerY, level, 120);
          ctx.strokeStyle =
            theme.id === 'spatial'
              ? index % 2 === 0
                ? 'rgba(192, 132, 252, 0.5)'
                : 'rgba(244, 114, 182, 0.45)'
              : index % 2 === 0
                ? 'rgba(29, 78, 216, 0.55)'
                : 'rgba(56, 189, 248, 0.45)';
          ctx.lineWidth = ribbon.lw * 5.5;
          ctx.stroke();
        });

        ctx.filter = 'blur(4px)';
        RIBBONS.forEach((ribbon, index) => {
          strokeRibbon(ribbon, centerY, level, 120);
          ctx.strokeStyle = horizontalGradient(gradSets[index]);
          ctx.globalAlpha = 0.68;
          ctx.lineWidth = ribbon.lw * 2.1;
          ctx.stroke();
        });

        ctx.filter = 'none';
        RIBBONS.forEach((ribbon, index) => {
          strokeRibbon(ribbon, centerY, level, 120);
          ctx.strokeStyle = horizontalGradient(gradSets[index]);
          ctx.globalAlpha = 0.92;
          ctx.lineWidth = ribbon.lw;
          ctx.stroke();
        });

        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.strokeStyle = horizontalGradient([
          'transparent',
          primary,
          '#FFFFFF',
          primary,
          'transparent'
        ]);
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (viz === 'dot-matrix') {
        // 15x15 dot-matrix field: radial wave, red core, cream dots (Nothing OS).
        const cols = 15;
        const rows = 15;
        const pitch = Math.min(width, height) / 16;
        const originX = width / 2 - (cols * pitch) / 2 + pitch / 2;
        const originY = height / 2 - (rows * pitch) / 2 + pitch / 2;
        const half = (cols - 1) / 2;
        const scale = pitch / 16;

        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const dx = x - half;
            const dy = y - half;
            const d = Math.sqrt(dx * dx + dy * dy);
            if (d >= 6.8) continue;
            const wave = Math.sin(d * 1.1 - time * 2.4) * 0.5 + 0.5;
            const r = (2 + wave * 3.2) * scale * (0.72 + level * 0.55);
            ctx.fillStyle =
              d < 2.2 ? '#D71921' : `rgba(244, 244, 240, ${0.2 + wave * 0.8})`;
            ctx.beginPath();
            ctx.arc(originX + x * pitch, originY + y * pitch, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (viz === 'cockpit-wave') {
        // Cockpit HUD horizon: amber + green sine traces around a center line.
        const amp = height / 176;
        ctx.strokeStyle = '#232A27';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();

        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 3) {
          const env = Math.sin((x / width) * Math.PI);
          const y =
            centerY +
            (Math.sin(x * 0.05 + time * 1.8) * 34 + Math.cos(x * 0.11 - time * 2.7) * 14) *
              env *
              amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = '#10B981';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 3) {
          const env = Math.sin((x / width) * Math.PI);
          const y = centerY - Math.sin(x * 0.04 - time * 2.2) * 22 * env * amp;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (viz === 'synth-wave') {
        // TE Synth OLED tape waveform: orange harmonic trace + amber playhead (themes/11 voice).
        const amp = height * (0.1 + 0.24 * level) * (0.8 + 0.2 * Math.sin(time * 2.4));
        ctx.strokeStyle = '#383834';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();

        ctx.strokeStyle = '#FF5500';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 4) {
          const env = Math.sin((x / width) * Math.PI);
          const y =
            centerY +
            Math.sin(x * 0.09 + time) * amp * env * Math.cos(x * 0.02 - time * 0.5);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.fillStyle = '#EAB308';
        ctx.fillRect(width / 2 - 1, 14, 2, height - 28);
      } else if (viz === 'cyber-wave') {
        // Cyberpunk Crimson Gold dual glow waves (themes/13 voice_13_cyberpunk_dual_wave)
        const ampScale = 0.6 + 0.4 * Math.min(1, level * 1.3);

        ctx.strokeStyle = '#FF1E56';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#FF1E56';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 4) {
          const env = Math.sin((x / width) * Math.PI);
          const y = centerY + Math.sin(x * 0.07 + time) * 40 * env * ampScale;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        ctx.strokeStyle = '#FFAC41';
        ctx.lineWidth = 2;
        ctx.shadowColor = '#FFAC41';
        ctx.beginPath();
        for (let x = 0; x <= width; x += 4) {
          const env = Math.sin((x / width) * Math.PI);
          const y = centerY - Math.sin(x * 0.05 - time * 1.3) * 28 * env * ampScale;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (viz === 'bars') {
        const count = 28;
        const padX = 20;
        const usableW = Math.max(40, width - padX * 2);
        const slotW = usableW / count;
        const barW = Math.max(3, slotW * 0.58);
        const accentBar = theme.id === 'nothing' ? '#D71921' : theme.id === 'synth' ? '#FF5500' : primary;
        const mainBar = theme.id === 'nothing' ? '#F4F4F0' : theme.id === 'synth' ? '#F4F3EE' : secondary;

        // Subtle center baseline
        ctx.strokeStyle = theme.id === 'synth' ? 'rgba(255,255,255,0.12)' : 'rgba(128,128,128,0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, centerY);
        ctx.lineTo(width - padX, centerY);
        ctx.stroke();

        for (let i = 0; i < count; i++) {
          const nx = i / (count - 1);
          const env = Math.pow(Math.sin(nx * Math.PI), 0.9);
          const pulse =
            0.35 +
            0.65 *
              Math.abs(
                Math.sin(time * 2.8 + i * 0.45) * 0.65 +
                  Math.cos(time * 1.9 - i * 0.28) * 0.35
              );
          const barH = Math.max(6, env * pulse * (height * 0.68) * Math.max(0.18, level * 1.35));
          const x = padX + i * slotW + (slotW - barW) / 2;
          const y = centerY - barH / 2;
          ctx.fillStyle = i % 5 === 0 ? accentBar : mainBar;
          ctx.globalAlpha = i % 5 === 0 ? 0.95 : 0.72;
          ctx.fillRect(x, y, barW, barH);
        }
      } else if (viz === 'swiss-bars') {
        // Swiss Grid: 16 bottom-aligned bars, every fourth crimson (themes/14/voice_14_swiss_grid_bars/code.html)
        const count = 16;
        const marginX = 4;
        const usableW = Math.max(40, width - marginX * 2);
        const slotW = usableW / count;
        const barW = Math.max(2, slotW * 0.7);
        const baseH = height * 0.14;
        const ampH = height * 0.68;
        for (let i = 0; i < count; i++) {
          const barH = baseH + Math.abs(Math.sin(time + i * 0.5)) * ampH;
          const x = marginX + i * slotW + (slotW - barW) / 2;
          ctx.fillStyle = i % 4 === 0 ? '#DC2626' : '#0A0A0A';
          ctx.fillRect(x, height - barH, barW, barH);
        }
      } else if (viz === 'oscilloscope') {
        // Technical gridlines
        ctx.strokeStyle = isLight ? 'rgba(10,10,10,0.08)' : 'rgba(16,185,129,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let gx = 0; gx <= width; gx += 32) {
          ctx.moveTo(gx, 0);
          ctx.lineTo(gx, height);
        }
        ctx.moveTo(0, centerY);
        ctx.lineTo(width, centerY);
        ctx.stroke();

        // Primary crisp trace
        ctx.beginPath();
        const steps = 120;
        for (let i = 0; i <= steps; i++) {
          const nx = i / steps;
          const x = nx * width;
          const env = Math.pow(Math.sin(nx * Math.PI), 1.2);
          const y =
            centerY +
            (Math.sin(nx * Math.PI * 6 - time * 3.2) * 0.6 +
              Math.cos(nx * Math.PI * 11 + time * 2.1) * 0.4) *
              (height * 0.34) *
              env *
              Math.max(0.16, level * 1.3);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = primary;
        ctx.lineWidth = theme.id === 'brutalist' ? 3 : 2.2;
        ctx.stroke();
      } else if (viz === 'ink-ripples') {
        // Concentric ink-wash ripples for E-Ink Paper (themes/04/voice.html)
        const cx = width / 2;
        const cy = height / 2;
        const maxR = Math.min(width, height) * 0.42;
        for (let i = 0; i < 4; i++) {
          const p = (time * 0.25 + i * 0.25) % 1;
          const r = 18 + p * maxR;
          ctx.strokeStyle =
            i === 0 ? `rgba(184, 80, 50, ${1 - p})` : `rgba(28, 25, 23, ${(1 - p) * 0.45})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#1C1917';
        ctx.beginPath();
        ctx.arc(cx, cy, 14, 0, Math.PI * 2);
        ctx.fill();
      } else if (viz === 'prism-ribbon') {
        // Edge-to-edge Orchid-Rose-Gold Prism Ribbon (themes/07/voice.html)
        const waves = [
          { amp: 34, freq: 0.022, spd: 0.7, color: 'rgba(192,132,252,0.85)' },
          { amp: 26, freq: 0.031, spd: -0.8, color: 'rgba(244,114,182,0.8)' },
          { amp: 18, freq: 0.045, spd: 0.9, color: 'rgba(251,191,36,0.7)' },
          { amp: 12, freq: 0.028, spd: -0.55, color: 'rgba(255,255,255,0.9)' }
        ];
        const ampScale = 0.15 + level * 1.85;
        ctx.globalCompositeOperation = 'lighter';
        const cy = height / 2;
        waves.forEach((w, idx) => {
          ctx.strokeStyle = w.color;
          ctx.lineWidth = idx === 3 ? 1.5 : 3;
          ctx.shadowColor = w.color;
          ctx.shadowBlur = 16;
          ctx.beginPath();
          for (let x = 0; x <= width; x += 2) {
            const env = Math.pow(Math.sin((x / width) * Math.PI), 1.6);
            const y = cy + Math.sin(x * w.freq + time * w.spd) * w.amp * env * ampScale;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });
        ctx.globalCompositeOperation = 'source-over';
        ctx.shadowBlur = 0;
        time += 0.03;
      } else if (viz === 'phosphor-spectrum') {
        // 20-column stacked LED phosphor spectrum (themes/08/voice_08_phosphor_spectrum/code.html)
        const cols = 20;
        const gap = 4;
        const cw = Math.max(8, Math.floor((width - 12 - (cols - 1) * gap) / cols));
        const totalW = cols * cw + (cols - 1) * gap;
        const startX = (width - totalW) / 2;
        const maxRows = Math.max(8, Math.floor((height - 16) / 11));
        const amp = 0.25 + level * 1.15;
        for (let i = 0; i < cols; i++) {
          const lvl = Math.min(
            maxRows,
            Math.max(2, Math.floor((2 + Math.abs(Math.sin(time * 2.4 + i * 0.45)) * (maxRows - 2)) * amp))
          );
          for (let j = 0; j < lvl; j++) {
            ctx.fillStyle = j >= maxRows - 3 ? '#FBBF24' : '#34D399';
            ctx.fillRect(startX + i * (cw + gap), height - 10 - j * 11, cw, 7);
          }
        }
      } else if (viz === 'brutalist-bars') {
        // 11 chunky neo-brutalist bars with hard #111111 shadow & border (themes/06/voice.html)
        const palette = ['#D9F99D', '#FDE047', '#FF4D29', '#FDBA74'];
        const n = 11;
        const gap = 7;
        const barW = Math.max(12, Math.floor((width - 20 - (n - 1) * gap) / n));
        const totalW = n * barW + (n - 1) * gap;
        const startX = (width - totalW) / 2;
        const amp = 0.35 + level * 0.65;
        for (let i = 0; i < n; i++) {
          const h = 28 + Math.abs(Math.sin(time * 2.2 + i * 0.55)) * (height * 0.56) * amp;
          const x = startX + i * (barW + gap);
          const y = (height - h) / 2;
          ctx.fillStyle = '#111111';
          ctx.fillRect(x + 3, y + 3, barW, h);
          ctx.fillStyle = palette[i % palette.length];
          ctx.fillRect(x, y, barW, h);
          ctx.strokeStyle = '#111111';
          ctx.lineWidth = 2;
          ctx.strokeRect(x, y, barW, h);
        }
      } else if (viz === 'm3-blob') {
        // Organic morphing lavender-plum blob for Material You (themes/05/voice.html)
        const cx = width / 2;
        const cy = height / 2;
        const baseR = Math.min(width, height) * 0.29;
        const pulse = baseR * (1 + level * 0.22);
        const wobble = 1 + level * 1.4;
        const grad = ctx.createRadialGradient(
          cx - pulse * 0.22,
          cy - pulse * 0.34,
          pulse * 0.2,
          cx,
          cy,
          pulse * 1.28
        );
        grad.addColorStop(0, '#EADDFF');
        grad.addColorStop(0.55, '#D0BCFF');
        grad.addColorStop(1, '#4F378B');
        ctx.fillStyle = grad;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.08) {
          const r =
            pulse +
            Math.sin(a * 3 + time * 1.5) * 9 * wobble +
            Math.cos(a * 5 - time * 1.95) * 5 * wobble;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      } else {
        // ink-wave: calm harmonic curves for Niagara, E-Ink, Editorial, Botanical, Kyoto, Material
        const curves = [
          { amp: 34, freq: 1.8, speed: 1.4, phase: 0, color: primary, lw: 2.2, alpha: 0.9 },
          { amp: 24, freq: 2.5, speed: -1.1, phase: 1.6, color: secondary, lw: 1.5, alpha: 0.55 },
          { amp: 16, freq: 3.1, speed: 0.9, phase: 3.1, color: tertiary, lw: 1.1, alpha: 0.35 }
        ];
        for (const c of curves) {
          strokeRibbon({ amp: c.amp, freq: c.freq, speed: c.speed, phase: c.phase, lw: c.lw }, centerY, Math.max(0.2, level * 1.2), 120);
          ctx.strokeStyle = c.color;
          ctx.globalAlpha = c.alpha;
          ctx.lineWidth = c.lw;
          ctx.stroke();
        }
        ctx.globalAlpha = 0.2;
        ctx.beginPath();
        ctx.moveTo(24, centerY);
        ctx.lineTo(width - 24, centerY);
        ctx.strokeStyle = onSurface;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      ctx.restore();

      if (!reduced) {
        time += viz === 'swiss-bars' ? 0.06 : 0.026;
        raf = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [active, themeId]);

  return (
    <canvas
      ref={canvasRef}
      aria-label="Voice timeline flow"
      className={
        activeTheme.id === 'nothing'
          ? 'block h-60 w-60'
          : activeTheme.id === 'cockpit' || activeTheme.id === 'synth' || activeTheme.id === 'swiss'
            ? 'block h-44 w-full'
            : activeTheme.id === 'cyberpunk'
              ? 'block h-48 w-full'
              : 'block h-52 w-full'
      }
    />
  );
}
