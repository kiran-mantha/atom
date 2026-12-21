import { useEffect, useRef } from 'react';

interface EditorialHaloProps {
  energy: number;
  active: boolean;
}

/** Theme 09 voice visualizer: a soft gold halo with pulsing concentric rings. */
export function EditorialHalo({ energy, active }: EditorialHaloProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const energyRef = useRef(energy);
  const activeRef = useRef(active);
  energyRef.current = energy;
  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 256;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let phase = 0;
    let last = performance.now();
    let smooth = activeRef.current ? Math.max(0, Math.min(1, energyRef.current)) : 0;

    const render = (now: number) => {
      const elapsed = Math.min(64, Math.max(0, now - last));
      last = now;
      const level = Math.max(0, Math.min(1, energyRef.current));
      const target = activeRef.current ? level : 0;
      // Ease the level so sharp audio peaks and playback gaps don't jolt the ring.
      const ease = 1 - Math.exp(-elapsed / 110);
      smooth += (target - smooth) * ease;
      phase += elapsed * 0.0024; // time-based phase: 2.4 rad/s

      const pulse = Math.min(112, 68 + Math.sin(phase) * 8 + smooth * 12);
      ctx.clearRect(0, 0, size, size);

      const gradient = ctx.createRadialGradient(128, 128, 18, 128, 128, pulse + 28);
      gradient.addColorStop(0, 'rgba(212, 163, 115, 0.45)');
      gradient.addColorStop(0.6, 'rgba(212, 163, 115, 0.12)');
      gradient.addColorStop(1, 'rgba(212, 163, 115, 0)');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(128, 128, pulse + 28, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#D4A373';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(128, 128, pulse, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(239, 231, 222, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(128, 128, pulse * 0.65, 0, Math.PI * 2);
      ctx.stroke();

      if (!prefersReduced) frame = requestAnimationFrame(render);
    };

    if (prefersReduced) {
      render(last);
    } else {
      frame = requestAnimationFrame(render);
    }
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="h-64 w-64" />;
}
