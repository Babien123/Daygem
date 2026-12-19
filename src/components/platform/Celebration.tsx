"use client";

import { useEffect, useRef } from "react";

/**
 * The finish fireworks: a full-screen canvas over the results that fires when the score lands.
 * A flash and a shockwave, then a burst of confetti (diamonds, ribbons and sparkles) in the game's
 * colour with gold and white. "top" gets a second burst and glitter that keeps falling for a while.
 * Draws nothing for "low" runs and with reduced motion. Never blocks clicks.
 */
export type CelebrationLevel = "top" | "good" | "ok" | "low";

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  size: number;
  color: string;
  shape: 0 | 1 | 2; // diamond, ribbon, sparkle
  life: number;
  age: number;
  wobble: number;
}

export function Celebration({ level, color, delayMs = 1250, anchor }: { level: CelebrationLevel; color: string; delayMs?: number; anchor?: React.RefObject<HTMLElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (level === "low") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // The game colour may be a CSS variable; resolve it once.
    const probe = document.createElement("span");
    probe.style.color = color;
    document.body.appendChild(probe);
    const main = getComputedStyle(probe).color || "#8b7cf6";
    probe.remove();
    const palette = [main, main, "#ffd76a", "#fff4cf", "#ffffff", "#b6a8ff"];

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    // Bursts come from the anchor's centre (the score), wherever it is on screen.
    let ox = w / 2;
    let oy = h * 0.3;
    const aim = () => {
      const r = anchor?.current?.getBoundingClientRect();
      if (r && r.width) {
        ox = r.left + r.width / 2;
        oy = r.top + r.height / 2;
      }
    };

    const parts: P[] = [];
    const rings: { t0: number; strength: number }[] = [];
    let flashAt = -1;
    const small = Math.min(w, h) < 700;

    const burst = (count: number, power: number) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (0.35 + Math.random() * 0.65) * power * (small ? 0.75 : 1);
        parts.push({
          x: ox + Math.cos(a) * 20,
          y: oy + Math.sin(a) * 14,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp * 0.82 - power * 0.28,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.3,
          size: 4 + Math.random() * (small ? 6 : 8),
          color: palette[Math.floor(Math.random() * palette.length)]!,
          shape: Math.random() < 0.45 ? 0 : Math.random() < 0.7 ? 1 : 2,
          life: 1700 + Math.random() * 1400,
          age: 0,
          wobble: Math.random() * 10,
        });
      }
    };
    const glitter = (count: number) => {
      for (let i = 0; i < count; i++) {
        parts.push({
          x: Math.random() * w,
          y: -20 - Math.random() * h * 0.4,
          vx: (Math.random() - 0.5) * 0.6,
          vy: 1 + Math.random() * 1.6,
          rot: Math.random() * Math.PI,
          vr: (Math.random() - 0.5) * 0.2,
          size: 3 + Math.random() * 5,
          color: palette[Math.floor(Math.random() * palette.length)]!,
          shape: Math.random() < 0.5 ? 2 : 0,
          life: 3200 + Math.random() * 1600,
          age: 0,
          wobble: Math.random() * 10,
        });
      }
    };

    const big = level === "top";
    const timers = [
      window.setTimeout(() => {
        aim();
        flashAt = performance.now();
        rings.push({ t0: performance.now(), strength: big ? 1 : 0.7 });
        burst(big ? 150 : level === "good" ? 90 : 40, big ? 19 : 15);
      }, delayMs),
    ];
    if (big) {
      timers.push(window.setTimeout(() => {
        rings.push({ t0: performance.now(), strength: 0.6 });
        burst(80, 14);
      }, delayMs + 380));
      timers.push(window.setTimeout(() => glitter(small ? 60 : 110), delayMs + 600));
    }

    let raf = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min(40, Math.max(0, now - last));
      last = now;
      const k = dt / 16.67;
      ctx.clearRect(0, 0, w, h);

      if (flashAt > 0) {
        const t = (now - flashAt) / 420;
        if (t < 1) {
          const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, Math.min(w, h) * 0.8);
          g.addColorStop(0, `rgba(255,255,255,${0.22 * (1 - t)})`);
          g.addColorStop(0.35, `rgba(255,255,255,${0.06 * (1 - t)})`);
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, w, h);
        }
      }
      for (const r of rings) {
        const t = (now - r.t0) / 900;
        if (t < 0 || t > 1) continue;
        const e = 1 - (1 - t) ** 3;
        ctx.beginPath();
        ctx.ellipse(ox, oy, 30 + e * Math.min(w, 760) * 0.42 * r.strength, 18 + e * Math.min(w, 760) * 0.24 * r.strength, 0, 0, Math.PI * 2);
        ctx.strokeStyle = main;
        ctx.globalAlpha = (1 - t) * 0.7;
        ctx.lineWidth = 3 + (1 - t) * 6;
        ctx.shadowColor = main;
        ctx.shadowBlur = 20;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }

      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i]!;
        p.age += dt;
        if (p.age > p.life || p.y > h + 40) {
          parts.splice(i, 1);
          continue;
        }
        p.vx *= 0.985 ** k;
        p.vy = p.vy * 0.985 ** k + 0.32 * k;
        if (p.vy > 4.2) p.vy = 4.2;
        p.x += (p.vx + Math.sin((p.age / 260) + p.wobble) * 0.6) * k;
        p.y += p.vy * k;
        p.rot += p.vr * k;
        const fade = Math.min(1, (p.life - p.age) / 500);
        ctx.globalAlpha = fade;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 0) {
          const s = p.size;
          ctx.beginPath();
          ctx.moveTo(0, -s * 0.7);
          ctx.lineTo(s * 0.5, 0);
          ctx.lineTo(0, s * 0.7);
          ctx.lineTo(-s * 0.5, 0);
          ctx.closePath();
          ctx.fill();
        } else if (p.shape === 1) {
          // A ribbon that flips as it turns.
          const flip = Math.abs(Math.cos(p.age / 120 + p.wobble));
          ctx.fillRect(-p.size * 0.5, -p.size * 0.22 * flip, p.size, p.size * 0.44 * flip + 0.6);
        } else {
          const tw = 0.6 + 0.4 * Math.sin(p.age / 90 + p.wobble);
          const s = p.size * tw;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(0, 0, s, 0);
          ctx.quadraticCurveTo(0, 0, 0, s);
          ctx.quadraticCurveTo(0, 0, -s, 0);
          ctx.quadraticCurveTo(0, 0, 0, -s);
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const stop = window.setTimeout(() => cancelAnimationFrame(raf), delayMs + 8000);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(stop);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [level, color, delayMs, anchor]);

  return <canvas ref={ref} aria-hidden style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none", zIndex: 60 }} />;
}
