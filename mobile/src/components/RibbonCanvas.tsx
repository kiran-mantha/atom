import { useEffect, useRef } from 'react';

interface Ribbon {
  amp: number;
  freq: number;
  speed: number;
  phase: number;
  lw: number;
  grad: string[];
}

const RIBBONS: Ribbon[] = [
  { amp: 46, freq: 1.5, speed: 1.4, phase: 0.2, lw: 3.0, grad: ['#1D4ED8', '#38BDF8', '#A855F7', '#38BDF8', '#1D4ED8'] },
  { amp: 38, freq: 2.1, speed: -1.7, phase: 1.8, lw: 2.6, grad: ['#0EA5E9', '#89CEFF', '#EC4899', '#F59E0B', '#1D4ED8'] },
  { amp: 52, freq: 1.2, speed: 1.1, phase: 3.4, lw: 3.0, grad: ['#1D4ED8', '#7DD3FC', '#FFFFFF', '#C084FC', '#1D4ED8'] },
  { amp: 28, freq: 2.7, speed: 2.1, phase: 4.9, lw: 2.4, grad: ['#38BDF8', '#FDE68A', '#FFFFFF', '#38BDF8', '#1D4ED8'] }
];

/** Luminous multi-ribbon visualizer driven by live audio energy. */
export function RibbonCanvas({ energy, active }: { energy: number; active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const energyRef = useRef(energy);
  energyRef.current = energy;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth || 360;
      height = canvas.clientHeight || 220;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    let time = 1.25;
    let current = active ? 0.6 : 0.1;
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
        const wave2 = Math.cos(nx * Math.PI * 2 * (ribbon.freq * 0.65) + time * (ribbon.speed * 0.8) - ribbon.phase);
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
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);

      const centerY = height * 0.5;
      const steps = 140;
      const pitchMod = 0.82 + 0.18 * Math.sin(time * 2.3);
      const level = current * pitchMod;

      ctx.globalCompositeOperation = 'lighter';

      ctx.filter = 'blur(14px)';
      RIBBONS.forEach((ribbon, index) => {
        strokeRibbon(ribbon, centerY, level, steps);
        ctx.strokeStyle = index % 2 === 0 ? 'rgba(29, 78, 216, 0.55)' : 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = ribbon.lw * 5.5;
        ctx.stroke();
      });

      ctx.filter = 'blur(4px)';
      RIBBONS.forEach((ribbon) => {
        strokeRibbon(ribbon, centerY, level, steps);
        ctx.strokeStyle = horizontalGradient(ribbon.grad);
        ctx.globalAlpha = 0.68;
        ctx.lineWidth = ribbon.lw * 2.1;
        ctx.stroke();
      });

      ctx.filter = 'none';
      RIBBONS.forEach((ribbon) => {
        strokeRibbon(ribbon, centerY, level, steps);
        ctx.strokeStyle = horizontalGradient(ribbon.grad);
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = ribbon.lw;
        ctx.stroke();
      });

      const baseline = ctx.createLinearGradient(0, 0, width, 0);
      baseline.addColorStop(0, 'rgba(56, 189, 248, 0.15)');
      baseline.addColorStop(0.2, 'rgba(56, 189, 248, 0.75)');
      baseline.addColorStop(0.5, 'rgba(255, 255, 255, 0.95)');
      baseline.addColorStop(0.8, 'rgba(56, 189, 248, 0.75)');
      baseline.addColorStop(1, 'rgba(56, 189, 248, 0.15)');
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(0, centerY);
      ctx.lineTo(width, centerY);
      ctx.strokeStyle = baseline;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.restore();

      if (!reduced) {
        time += 0.026;
        raf = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, [active]);

  return <canvas ref={canvasRef} aria-label="Voice timeline flow" className="block h-56 w-full" />;
}
