import { useEffect, useRef } from 'react';

interface MatrixRainProps {
  enabled: boolean;
}

const CHARS = '01ABCDEF#$%&*+=<>/{}[]|:;~eufr4ncsec';

export function MatrixRain({ enabled }: MatrixRainProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let width = 0;
    let height = 0;
    const fontSize = 14;
    let drops: number[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = width;
      canvas.height = height;
      const columns = Math.max(1, Math.floor(width / fontSize));
      drops = Array.from({ length: columns }, () => Math.random() * -40);
    };

    resize();
    window.addEventListener('resize', resize);

    let lastTime = 0;
    const stepMs = 55;

    const draw = (time: number) => {
      animId = requestAnimationFrame(draw);
      if (time - lastTime < stepMs) return;
      lastTime = time;

      ctx.fillStyle = 'rgba(7, 11, 9, 0.14)';
      ctx.fillRect(0, 0, width, height);

      ctx.font = `600 ${fontSize}px "IBM Plex Mono", monospace`;

      for (let i = 0; i < drops.length; i++) {
        const ch = CHARS[Math.floor(Math.random() * CHARS.length)];
        const x = i * fontSize;
        const y = drops[i] * fontSize;

        // Brighter head glyph, softer phosphor trail
        ctx.fillStyle = Math.random() > 0.92 ? '#86EFAC' : 'rgba(34, 197, 94, 0.42)';
        ctx.fillText(ch, x, y);

        if (y > height && Math.random() > 0.97) {
          drops[i] = 0;
        }
        drops[i] += 1;
      }
    };

    animId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-45"
    />
  );
}
