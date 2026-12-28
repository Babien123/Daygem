import { FIRE, type FlameLevel } from "./flame-gl";

/**
 * Sparks thrown by a flame. Some just float up and die; the rest curl through the air and are drawn into
 * the small flame in the top bar. Drawn over the whole window for a second or two, then gone.
 */
interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  /** Seconds before it leaves, and when it dies or arrives. */
  wait: number;
  life: number;
  home: boolean;
  spin: number;
  px: number;
  py: number;
}

const center = (r: DOMRect) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });

export function throwSparks({ from, to, big, level, strength, onLand }: { from: Element; to: Element | null; big: boolean; level: FlameLevel; strength: number; onLand: (first: boolean) => void }): () => void {
  const source = from.getBoundingClientRect();
  const goal = to?.getBoundingClientRect();
  // The bar may be hidden or scrolled away: then they all just float up.
  const homing = !!goal && goal.width > 0 && goal.bottom > 0 && goal.top < window.innerHeight;
  if (!homing) onLand(true);
  const el = document.createElement("canvas");
  const g = el.getContext("2d");
  if (!g) {
    if (homing) onLand(true);
    return () => {};
  }
  const W = document.documentElement.clientWidth;
  const H = window.innerHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  el.width = W * dpr;
  el.height = H * dpr;
  el.setAttribute("aria-hidden", "true");
  el.dataset.testid = "streak-sparks";
  el.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;z-index:70`;
  document.body.append(el);
  g.scale(dpr, dpr);
  const [heart, body, edge] = FIRE[level].map((c) => c.join(",")) as [string, string, string, string];
  const dot = document.createElement("canvas");
  dot.width = dot.height = 48;
  const d = dot.getContext("2d")!;
  const grad = d.createRadialGradient(24, 24, 0, 24, 24, 24);
  grad.addColorStop(0, `rgba(${heart},1)`);
  grad.addColorStop(0.16, `rgba(${body},0.95)`);
  grad.addColorStop(0.42, `rgba(${edge},0.32)`);
  grad.addColorStop(1, `rgba(${edge},0)`);
  d.fillStyle = grad;
  d.fillRect(0, 0, 48, 48);

  const start = { x: source.left + source.width / 2, y: source.bottom };
  const reach = (big ? 1 : 0.55) * strength;
  const sparks: Spark[] = Array.from({ length: Math.round((big ? 74 : 32) * strength) }, (_, i) => {
    const home = homing && i % 2 === 0;
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * (home ? 2.1 : 1.7);
    const speed = (180 + Math.random() * 420) * reach;
    const x = start.x + (Math.random() - 0.5) * 70 * reach;
    const y = start.y - (20 + Math.random() * 90) * reach;
    return { x, y, px: x, py: y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, size: (2 + Math.random() * 3.4) * (big ? 1.25 : 0.85), wait: Math.random() * (home ? 0.45 : 0.6), life: home ? 0.85 + Math.random() * 0.45 : 0.6 + Math.random() * 0.9, home, spin: (Math.random() - 0.5) * 9 };
  });
  const ages = new Float32Array(sparks.length);
  let landed = 0;
  let last = 0;
  let raf = 0;
  let live = true;
  const stop = () => {
    if (!live) return;
    live = false;
    window.cancelAnimationFrame(raf);
    el.remove();
  };
  const frame = (now: number) => {
    const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0.016;
    last = now;
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    // Followed as it moves, in case the page scrolls.
    const target = homing ? center(to!.getBoundingClientRect()) : null;
    let left = 0;
    sparks.forEach((p, i) => {
      const age = (ages[i]! += dt) - p.wait;
      if (age < 0) {
        left++;
        return;
      }
      const u = age / p.life;
      if (u >= 1) {
        if (p.home && p.size > 0) onLand(++landed === 1);
        p.size = 0;
        return;
      }
      left++;
      // Flight: thrown out, slowed by the air, turning a little.
      const drag = Math.exp(-dt * 3.4);
      p.vx = p.vx * drag + Math.cos(age * 7 + p.spin) * 90 * dt * p.spin * 0.4;
      p.vy = p.vy * drag - 70 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      let x = p.x;
      let y = p.y;
      if (p.home && target) {
        const pull = u ** 3 * (u * (u * 6 - 15) + 10);
        const k = Math.min(1, Math.max(0, pull));
        x += (target.x - x) * k;
        y += (target.y - y) * k ** 1.35;
      }
      const fade = p.home ? Math.min(1, u * 12) : Math.min(1, u * 12) * (1 - u) ** 0.8;
      const twinkle = 0.8 + 0.2 * Math.sin(age * 40 + p.spin * 9);
      const r = p.size * (p.home ? 1.15 - u * 0.35 : 1 - u * 0.5) * 2.7;
      // A short tail behind the fast ones.
      const tx = x - p.px;
      const ty = y - p.py;
      if (age > 0.03 && Math.hypot(tx, ty) > 2) {
        g.globalAlpha = fade * 0.5;
        g.strokeStyle = `rgb(${body})`;
        g.lineWidth = p.size * 0.55;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(x - tx * 1.7, y - ty * 1.7);
        g.lineTo(x, y);
        g.stroke();
      }
      g.globalAlpha = fade * twinkle;
      g.drawImage(dot, x - r, y - r, r * 2, r * 2);
      p.px = x;
      p.py = y;
    });
    if (left) raf = window.requestAnimationFrame(frame);
    else stop();
  };
  raf = window.requestAnimationFrame(frame);
  return stop;
}
