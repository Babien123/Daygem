/** The light a moving thing leaves behind on a canvas: one shape, as wide as you say at the thing and running out to a point where it was a moment ago. */
export class Tail {
  private spots: { x: number; y: number; at: number }[] = [];
  /** ms: how long it reaches back. */
  constructor(private readonly ms: number) {}

  push(x: number, y: number, now: number) {
    this.spots.push({ x, y, at: now });
    while (this.spots.length && now - this.spots[0]!.at > this.ms) this.spots.shift();
  }

  clear() {
    this.spots.length = 0;
  }

  /** The world under it moved. */
  shift(dx: number, dy = 0) {
    for (const p of this.spots) {
      p.x += dx;
      p.y += dy;
    }
  }

  /** Draw it a few times, wide and faint to narrow and bright. `wide` is half its width at the thing. `fade`: the light goes out toward the point, and the color must be #rrggbb. */
  draw(ctx: CanvasRenderingContext2D, color: string, wide: number, alpha = 1, fade = false) {
    const n = this.spots.length;
    if (n < 3) return;
    const back: [number, number][] = [];
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const p = this.spots[i]!;
      const from = this.spots[Math.max(0, i - 1)]!;
      const to = this.spots[Math.min(n - 1, i + 1)]!;
      const len = Math.hypot(to.x - from.x, to.y - from.y);
      const w = len ? (wide * i) / (n - 1) / len : 0;
      const nx = (from.y - to.y) * w;
      const ny = (to.x - from.x) * w;
      ctx.lineTo(p.x + nx, p.y + ny);
      back.push([p.x - nx, p.y - ny]);
    }
    for (let i = n - 1; i >= 0; i--) ctx.lineTo(back[i]![0], back[i]![1]);
    ctx.closePath();
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * alpha;
    if (fade) {
      const light = ctx.createLinearGradient(this.spots[n - 1]!.x, this.spots[n - 1]!.y, this.spots[0]!.x, this.spots[0]!.y);
      light.addColorStop(0, color);
      light.addColorStop(1, `${color}00`);
      ctx.fillStyle = light;
    } else ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = before;
  }
}
