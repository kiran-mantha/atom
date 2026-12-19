import { useEffect, useRef } from 'react';

interface BotanicalPetalsProps {
  energy: number;
  active: boolean;
}

/** Theme 12 voice visualizer: layered sage, forest, and terracotta petals. */
export function BotanicalPetals({ energy, active }: BotanicalPetalsProps) {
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

    canvas.width = 256;
    canvas.height = 256;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let t = 0;
    let level = 0;

    const draw = () => {
      // Drive the ripple from actual speech energy, not merely an active session.
      // Muted mic or silent gaps yield near-zero energy, so the petals stay calm.
      const raw = activeRef.current
        ? Math.max(0, Math.min(1, (energyRef.current - 0.14) / 0.86))
        : 0;
      level += (raw - level) * 0.14;

      ctx.clearRect(0, 0, 256, 256);
      const layers = [
        { r: 82, amp: 8, lobes: 6, color: 'rgba(107,143,113,0.28)', spd: 0.4 },
        { r: 62, amp: 6, lobes: 5, color: 'rgba(47,79,62,0.45)', spd: -0.6 },
        { r: 40, amp: 4, lobes: 4, color: 'rgba(201,122,91,0.75)', spd: 0.8 }
      ];

      layers.forEach((l, index) => {
        // Speech deepens the petal lobes and speeds the morph without changing overall size.
        const amp = l.amp + level * (7 - index * 1.5);
        ctx.fillStyle = l.color;
        ctx.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.06) {
          const rad = l.r + Math.sin(a * l.lobes + t * l.spd) * amp;
          const x = 128 + Math.cos(a) * rad;
          const y = 128 + Math.sin(a) * rad;
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();
      });

      t += 0.04 + level * 0.035;
      if (!prefersReduced) frame = requestAnimationFrame(draw);
    };

    draw();
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvasRef} aria-hidden="true" className="h-64 w-64" />;
}
