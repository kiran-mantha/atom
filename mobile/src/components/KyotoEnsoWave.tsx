import { useEffect, useRef } from 'react';

interface KyotoEnsoWaveProps {
  energy: number;
  active: boolean;
}

/** Theme 15 voice visualizer: a brushed matcha enso ring with a terracotta wave. */
export function KyotoEnsoWave({ energy, active }: KyotoEnsoWaveProps) {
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
    let level = 0;

    const draw = () => {
      const raw = activeRef.current ? Math.max(0, Math.min(1, energyRef.current)) : 0;
      level += (raw - level) * 0.12;

      ctx.clearRect(0, 0, size, size);

      // Brushed matcha enso ring with a breathing gap.
      ctx.strokeStyle = '#84A96C';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(128, 128, 74, 0.2 + t * 0.3, Math.PI * 1.85 + t * 0.3);
      ctx.stroke();

      // Terracotta waveform through the centre, amplitude driven by speech energy.
      const amp = 12 + level * 16;
      ctx.strokeStyle = '#D96B43';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 48; x <= 208; x += 3) {
        const env = Math.sin(((x - 48) / 160) * Math.PI);
        const y = 128 + Math.sin(x * 0.08 + t * 2) * amp * env;
        if (x === 48) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      t += 0.03;
      if (!prefersReduced) frame = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="h-64 w-64" />;
}
