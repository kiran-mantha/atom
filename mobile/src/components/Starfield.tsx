import { useEffect, useRef } from 'react';
import { getTheme, type ThemeId } from '../lib/themes';

type Variant = 'space' | 'amoled';

interface Firefly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  radius: number;
  colorIndex: number;
}

const SPRITE_PX = 64;

/**
 * Pre-renders a firefly glow once per colour. Drawing this sprite each frame is
 * far cheaper than building a radial gradient per particle per frame, which is
 * what used to run the phone's GPU flat out.
 */
function buildSprite([r, g, b]: [number, number, number], isLight: boolean): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = SPRITE_PX;
  sprite.height = SPRITE_PX;
  const sctx = sprite.getContext('2d');
  if (!sctx) return sprite;
  const c = SPRITE_PX / 2;
  const grad = sctx.createRadialGradient(c, c, 0, c, c, c);
  grad.addColorStop(0, isLight ? `rgba(${r}, ${g}, ${b}, 0.65)` : `rgba(255, 255, 255, 0.9)`);
  grad.addColorStop(0.18, `rgba(${r}, ${g}, ${b}, 0.5)`);
  grad.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, 0.14)`);
  grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, SPRITE_PX, SPRITE_PX);
  return sprite;
}

/**
 * Ambient backdrop: theme-matched canvas (AMOLED, blooms, grid, or scanlines) + fireflies.
 *
 * Battery notes:
 *  - `fireflies={false}` paints the backdrop once and never schedules a frame.
 *  - The animation loop stops while the app is backgrounded.
 *  - Blooms/grids are baked into an offscreen layer and only re-painted on resize.
 */
export function Starfield({
  variant = 'space',
  fireflies = true,
  themeId
}: {
  variant?: Variant;
  fireflies?: boolean;
  themeId?: ThemeId;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const theme = getTheme(themeId);
    const isLight = theme.scheme === 'light';
    const canvasEl = canvas;
    const g = ctx;

    let width = 0;
    let height = 0;
    let raf = 0;
    let running = false;
    const particles: Firefly[] = [];
    const sprites = theme.fireflyPalette.map((rgb) => buildSprite(rgb, isLight));
    const backdrop = document.createElement('canvas');

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const animate = fireflies && !reduced;

    const paintBackdrop = () => {
      backdrop.width = canvasEl.width;
      backdrop.height = canvasEl.height;
      const bctx = backdrop.getContext('2d');
      if (!bctx) return;
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.fillStyle =
        theme.id === 'orbital' && variant === 'amoled' ? '#000000' : theme.bgSolid;
      bctx.fillRect(0, 0, backdrop.width, backdrop.height);

      const dpr = canvasEl.width / Math.max(width, 1);
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (theme.backdrop === 'starfield' && variant === 'space') {
        const blooms = [
          { x: width * 0.22, y: height * 0.08, r: Math.max(width, height) * 0.38, color: '14, 165, 233', alpha: 0.16 },
          { x: width * 0.72, y: height * 0.44, r: Math.max(width, height) * 0.46, color: '30, 58, 138', alpha: 0.18 },
          { x: width * 0.35, y: height * 0.88, r: Math.max(width, height) * 0.38, color: '217, 119, 6', alpha: 0.14 }
        ];
        for (const bloom of blooms) {
          const grad = bctx.createRadialGradient(bloom.x, bloom.y, 0, bloom.x, bloom.y, bloom.r);
          grad.addColorStop(0, `rgba(${bloom.color}, ${bloom.alpha})`);
          grad.addColorStop(0.5, `rgba(${bloom.color}, ${bloom.alpha * 0.45})`);
          grad.addColorStop(1, `rgba(${bloom.color}, 0)`);
          bctx.fillStyle = grad;
          bctx.beginPath();
          bctx.arc(bloom.x, bloom.y, bloom.r, 0, Math.PI * 2);
          bctx.fill();
        }
      } else if (theme.backdrop === 'gradient-bloom') {
        const blooms = [
          { x: width * 0.2, y: height * 0.1, r: Math.max(width, height) * 0.45, color: '168, 85, 247', alpha: 0.26 },
          { x: width * 0.8, y: height * 0.45, r: Math.max(width, height) * 0.5, color: '236, 72, 153', alpha: 0.2 },
          { x: width * 0.35, y: height * 0.88, r: Math.max(width, height) * 0.45, color: '245, 158, 11', alpha: 0.18 }
        ];
        for (const bloom of blooms) {
          const grad = bctx.createRadialGradient(bloom.x, bloom.y, 0, bloom.x, bloom.y, bloom.r);
          grad.addColorStop(0, `rgba(${bloom.color}, ${bloom.alpha})`);
          grad.addColorStop(0.55, `rgba(${bloom.color}, ${bloom.alpha * 0.4})`);
          grad.addColorStop(1, `rgba(${bloom.color}, 0)`);
          bctx.fillStyle = grad;
          bctx.beginPath();
          bctx.arc(bloom.x, bloom.y, bloom.r, 0, Math.PI * 2);
          bctx.fill();
        }
      } else if (theme.backdrop === 'grid') {
        bctx.strokeStyle = isLight ? 'rgba(10, 10, 10, 0.045)' : 'rgba(245, 158, 11, 0.05)';
        bctx.lineWidth = 1;
        const step = 28;
        bctx.beginPath();
        for (let x = 0; x <= width; x += step) {
          bctx.moveTo(x, 0);
          bctx.lineTo(x, height);
        }
        for (let y = 0; y <= height; y += step) {
          bctx.moveTo(0, y);
          bctx.lineTo(width, y);
        }
        bctx.stroke();
      } else if (theme.backdrop === 'scanlines') {
        bctx.fillStyle =
          theme.id === 'cyberpunk' ? 'rgba(255, 30, 86, 0.035)' : 'rgba(16, 185, 129, 0.035)';
        for (let y = 0; y < height; y += 4) {
          bctx.fillRect(0, y, width, 1);
        }
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvasEl.width = Math.floor(width * dpr);
      canvasEl.height = Math.floor(height * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintBackdrop();
      paint();
    };

    for (let i = 0; i < 36; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00045,
        vy: (Math.random() - 0.5) * 0.00045,
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025,
        radius: 1.8 + Math.random() * 2.2,
        colorIndex: i % theme.fireflyPalette.length
      });
    }

    /** Draws one full frame from the cached backdrop + cached sprites. */
    function paint() {
      g.setTransform(
        canvasEl.width / Math.max(width, 1),
        0,
        0,
        canvasEl.height / Math.max(height, 1),
        0,
        0
      );
      g.globalAlpha = 1;
      g.drawImage(backdrop, 0, 0, width, height);
      if (!fireflies) return;

      for (const f of particles) {
        const px = f.x * width;
        const py = f.y * height;
        const glow = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(f.phase));
        const size = f.radius * 10;
        g.globalAlpha = Math.min(1, 0.25 + glow * 0.75);
        g.drawImage(sprites[f.colorIndex], px - size / 2, py - size / 2, size, size);
      }
      g.globalAlpha = 1;
    }

    const frame = () => {
      raf = 0;
      if (!running) return;
      for (const f of particles) {
        f.phase += f.speed;
        f.x += f.vx + Math.sin(f.phase * 0.7) * 0.0002;
        f.y += f.vy + Math.cos(f.phase * 0.6) * 0.0002;
        if (f.x < -0.05) f.x = 1.05;
        if (f.x > 1.05) f.x = -0.05;
        if (f.y < -0.05) f.y = 1.05;
        if (f.y > 1.05) f.y = -0.05;
      }
      paint();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (running || !animate) return;
      running = true;
      if (!raf) raf = requestAnimationFrame(frame);
    };

    const stop = () => {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    // Static backdrop still needs one paint, even when animation is off.
    resize();
    start();

    window.addEventListener('resize', resize);
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop();
      else start();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [variant, fireflies, themeId]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 h-full w-full pointer-events-none"
    />
  );
}

