import { useEffect, useRef } from 'react';

export function StarfieldCanvas({ elevated = false }: { elevated?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let rafId = 0;
    const STAR_COUNT = 420;

    const createStar = () => {
      const tintRoll = Math.random();
      const color =
        tintRoll > 0.74
          ? '137, 206, 255'
          : tintRoll > 0.54
            ? '79, 219, 200'
            : '223, 226, 238';
      return {
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: Math.random() || 0.5,
        size: Math.random() * 1.7 + 0.6,
        color
      };
    };

    const stars = Array.from({ length: STAR_COUNT }, createStar);

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Deep-space nebula clouds so smoked-glass backdrop blur visibly diffuses luminous depth
      const grad1 = ctx.createRadialGradient(
        width * 0.3,
        height * 0.28,
        0,
        width * 0.3,
        height * 0.28,
        Math.max(width, height) * 0.55
      );
      grad1.addColorStop(0, 'rgba(14, 165, 233, 0.16)');
      grad1.addColorStop(0.55, 'rgba(15, 28, 46, 0.08)');
      grad1.addColorStop(1, 'rgba(10, 14, 22, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, width, height);

      const grad2 = ctx.createRadialGradient(
        width * 0.78,
        height * 0.68,
        0,
        width * 0.78,
        height * 0.68,
        Math.max(width, height) * 0.5
      );
      grad2.addColorStop(0, 'rgba(79, 219, 200, 0.12)');
      grad2.addColorStop(0.5, 'rgba(14, 165, 233, 0.06)');
      grad2.addColorStop(1, 'rgba(10, 14, 22, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;

      for (const s of stars) {
        if (!prefersReduced) {
          s.z -= 0.0016;
          if (s.z <= 0.02) {
            s.x = (Math.random() - 0.5) * 2;
            s.y = (Math.random() - 0.5) * 2;
            s.z = 1;
          }
        }
        const px = cx + (s.x / s.z) * cx * 0.9;
        const py = cy + (s.y / s.z) * cy * 0.9;
        if (px < -10 || px > width + 10 || py < -10 || py > height + 10) continue;

        const depth = 1 - s.z;
        const radius = s.size * (0.6 + depth * 1.5);
        const alpha = Math.min(1, 0.3 + depth * 0.7);
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(2)})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="starfield-canvas"
      style={{ zIndex: elevated ? 50 : 0 }}
    />
  );
}
