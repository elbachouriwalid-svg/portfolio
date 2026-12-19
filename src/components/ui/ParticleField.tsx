"use client";
import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  life: number;
  maxLife: number;
}

/* Technology-blue palette (electric, cyan, ice, royal) */
const COLORS = ["#1677FF", "#36C5F0", "#B9E8FF", "#5AA9FF"];
/* connection lines are batched into a few opacity levels → 4 strokes per frame instead of one per pair */
const LINE_LEVELS = 4;
const LINK_DIST = 120;

/**
 * Light 2D particle field used in page headers.
 * Same look as before, but cheap: it only animates while visible on screen
 * and the tab is active, and draws all connection lines in a few batched paths.
 */
export function ParticleField({ count = 60 }: { count?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    // decorative only: skip entirely for users who prefer reduced motion
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const particles: Particle[] = [];
    let raf = 0;
    let onScreen = true;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const spawn = (): Particle => ({
      x: Math.random() * canvas.width,
      y: canvas.height + 10,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -(Math.random() * 0.5 + 0.2),
      size: Math.random() * 2 + 0.5,
      color: Math.floor(Math.random() * COLORS.length),
      life: 0,
      maxLife: Math.random() * 200 + 100,
    });

    for (let i = 0; i < count; i++) {
      const p = spawn();
      p.y = Math.random() * (canvas.height || 600);
      p.life = Math.random() * p.maxLife;
      particles.push(p);
    }

    const paths = Array.from({ length: LINE_LEVELS }, () => new Path2D());

    const draw = () => {
      raf = 0;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // connection lines, bucketed by opacity
      for (let k = 0; k < LINE_LEVELS; k++) paths[k] = new Path2D();
      const d2max = LINK_DIST * LINK_DIST;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < d2max) {
            const level = Math.min(LINE_LEVELS - 1, Math.floor((1 - Math.sqrt(d2) / LINK_DIST) * LINE_LEVELS));
            paths[level].moveTo(a.x, a.y);
            paths[level].lineTo(b.x, b.y);
          }
        }
      }
      ctx.lineWidth = 0.5;
      for (let k = 0; k < LINE_LEVELS; k++) {
        ctx.strokeStyle = `rgba(185, 232, 255, ${(((k + 0.5) / LINE_LEVELS) * 0.08).toFixed(3)})`;
        ctx.stroke(paths[k]);
      }

      // particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.life++;
        p.x += p.vx;
        p.y += p.vy;
        ctx.globalAlpha = Math.max(0, Math.sin((p.life / p.maxLife) * Math.PI) * 0.7);
        ctx.fillStyle = COLORS[p.color];
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.life >= p.maxLife || p.y < -10) particles[i] = spawn();
      }
      ctx.globalAlpha = 1;

      schedule();
    };

    const schedule = () => {
      if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };

    // pause when scrolled out of view or when the tab is hidden
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) schedule();
      else stop();
    });
    io.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : schedule());
    document.addEventListener("visibilitychange", onVisibility);

    schedule();
    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [count]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ opacity: 0.45 }}
    />
  );
}
