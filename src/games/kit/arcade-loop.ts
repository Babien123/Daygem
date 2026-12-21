/*
 * Small helpers shared by the newer canvas arcade games (Grapple, Bounce, Tilt,
 * Lantern, Herd): a time-based rAF loop with dt clamping, the field "hurt" flash,
 * pointer-to-world mapping and a slim time bar drawn on the canvas.
 */

/** Runs frame(dt, now) every animation frame until it returns false or the returned stop() is called. dt is clamped to 0..50 ms. */
export function runLoop(frame: (dt: number, now: number) => boolean | void): () => void {
  let raf = 0;
  let alive = true;
  let last = performance.now();
  const tick = (now: number) => {
    if (!alive) return;
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
    last = now;
    if (frame(dt, now) !== false) raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => {
    alive = false;
    cancelAnimationFrame(raf);
  };
}

/** Replays the ArcadeField `data-hurt` flash on the field element. */
export function hurtFlash(el: HTMLElement | null) {
  if (!el) return;
  el.removeAttribute("data-hurt");
  void el.offsetWidth;
  el.setAttribute("data-hurt", "");
}

/** Maps a pointer event to world units for a field w x h world units in size. */
export function toWorld(e: { clientX: number; clientY: number }, el: Element, w: number, h: number) {
  const r = el.getBoundingClientRect();
  return { x: ((e.clientX - r.left) / Math.max(1, r.width)) * w, y: ((e.clientY - r.top) / Math.max(1, r.height)) * h };
}

/** A rounded time / fuel bar. frac 0..1. Warm when low. */
export function drawBar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, frac: number, color = "#a497ff") {
  const f = Math.max(0, Math.min(1, frac));
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fill();
  if (f <= 0) return;
  ctx.fillStyle = f < 0.2 ? "#ef8a6b" : color;
  roundRect(ctx, x, y, Math.max(h, w * f), h, h / 2);
  ctx.fill();
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
