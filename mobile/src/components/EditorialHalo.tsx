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
    canvas.width = size;
    canvas.height = size;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let t = 0;

    const draw = () => {
      const level = Math.max(0, Math.min(1, energyRef.current));
      const pulse = Math.min(112, 68 + Math.sin(t) * 8 + (activeRef.current ? level * 12 : 0));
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

      t += 0.04;
      if (!prefersReduced) frame = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="h-64 w-64" />;
}
