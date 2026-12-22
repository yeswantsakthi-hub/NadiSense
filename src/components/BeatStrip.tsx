import { useEffect, useRef } from 'react';
import { ppgPulse } from '../data/mockModel';
import { beatLog } from '../store/liveStore';

interface Props {
  label: string;
  windowMs?: number;
  className?: string;
  /** CSS colour variable for the trace. */
  colorVar?: string;
}

/**
 * Scrolling pulse strip. The v1 ring sends beat times, not a raw waveform, so each beat the ring
 * reports is drawn as one stylised pulse at its real time. No beats → a flat line; nothing invented.
 * Beats flagged for movement are drawn in the warning colour.
 */
export function BeatStrip({ label, windowMs = 6000, className = '', colorVar = '--trace' }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const css = getComputedStyle(document.documentElement);
    const color = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
    const trace = color(colorVar, '#f7f3f1');
    const warn = color('--amber', '#e8b44c');
    const tick = color('--line-strong', '#453f3f');
    const head = color('--brand-fill', '#d3202d');

    const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0;
    let height = 0;
    let dpr = 1;
    const resize = () => {
      dpr = window.devicePixelRatio || 1;
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let frame = 0;
    let lastDraw = 0;
    const draw = (perfNow: number) => {
      frame = requestAnimationFrame(draw);
      if (motionQuery.matches && perfNow - lastDraw < 1000) return;
      lastDraw = perfNow;

      const now = Date.now();
      const left = now - windowMs;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (!width) return;
      // The needle stops short of the edge, so a scrollbar or rounded screen corner never hides it.
      const end = width - 24;

      // One tick per second along the foot, like the time marks on a paper strip.
      ctx.fillStyle = tick;
      for (let g = Math.ceil(left / 1000) * 1000; g <= now; g += 1000) {
        ctx.fillRect(Math.round(((g - left) / windowMs) * end), height - 8, 2, 8);
      }

      // Only beats that can still be on screen.
      const beats = beatLog.filter((b) => b.at > left - 1500);
      const base = height * 0.82;
      const amp = height * 0.7;
      const yAt = (t: number) => {
        let v = 0;
        let motion = false;
        for (const b of beats) {
          const tau = (t - b.at) / 1000;
          if (tau < 0 || tau > 1.4) continue;
          const p = ppgPulse(tau, b.rrMs);
          v += p;
          if (b.motion && p > 0.05) motion = true;
        }
        return { y: base - Math.min(1.3, v) * amp, motion };
      };

      ctx.lineWidth = 3;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      let current: boolean | null = null;
      for (let x = 0; x <= end; x += 1) {
        const t = left + (x / end) * windowMs;
        const { y, motion } = yAt(t);
        if (motion !== current) {
          if (current !== null) ctx.stroke();
          ctx.beginPath();
          ctx.strokeStyle = motion ? warn : trace;
          ctx.moveTo(x, y);
          current = motion;
        } else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // The needle: where the trace is being written now.
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.arc(end, yAt(now).y, 6, 0, Math.PI * 2);
      ctx.fill();
    };
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [windowMs, colorVar]);

  return <canvas ref={canvasRef} role="img" aria-label={label} className={`block w-full ${className}`} />;
}
