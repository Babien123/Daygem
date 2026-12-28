"use client";

import { useEffect, useRef, useState } from "react";
import { HUES, type Hue } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, gem, glow, orb, Particles, paste, Shake, spikes, stamp, sunglow, wideView } from "@/games/kit/arcade";
import { hurtFlash, roundRect, runLoop } from "@/games/kit/arcade-loop";
import k from "@/games/kit/Stage.module.css";
import { Tail } from "@/games/kit/tail";
import type { GameViewProps } from "@/platform/types";
import { type AnchorKind, anchorPos, BRITTLE_T, GrappleSim, H, LIVES, pilot, PR, START_Y, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";
import s from "./Grapple.module.css";

const TAU = Math.PI * 2;
const GOLD = HUES.gold;
/** Plain gems never use gold, so a gold gem always stands out. */
const PLAIN = [HUES.teal, HUES.pink, HUES.ice, HUES.green, HUES.ruby];
const ANCHOR: Record<AnchorKind, Hue> = { plain: HUES.violet, brittle: HUES.orange, drift: HUES.green };

/** The rock along both sides, always the same: a number from 0 to 1 for each ledge. */
function wallShape(i: number) {
  const n = Math.sin(i * 12.9898) * 43758.5453;
  return n - Math.floor(n);
}
/** The rock further in: slower and deeper, lit along the edge. */
const FAR = { pace: 0.4, step: 19, out: 9, more: 9 };
/** The cliffs you climb between. They come round again every ten ledges. */
const CLIFF = { pace: 0.75, step: 15, out: 3, more: 7, ledges: 10 };
const LAP = CLIFF.step * CLIFF.ledges;
const STONE = ["#2f69e6", "#3b78f4", "#4784fb", "#3470ec", "#5590ff"];

/** A cut crystal, taller than wide, lit from the left. */
const crystal = (hue: Hue) => (g: CanvasRenderingContext2D) => {
  const face = (color: string, ...p: number[]) => {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g.lineTo(p[i]!, p[i + 1]!);
    g.fill();
  };
  face(hue.a, 0, -1, 0.72, 0, 0, 1, -0.72, 0);
  face("#ffffff", 0, -1, -0.72, 0, -0.16, -0.12);
  face(`rgb(${hue.tint})`, 0, -1, 0.72, 0, -0.16, -0.12);
  face(hue.b, 0.72, 0, 0, 1, -0.16, -0.12);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 0.09;
  g.lineJoin = "round";
  g.beginPath();
  g.moveTo(0, -1);
  g.lineTo(0.72, 0);
  g.lineTo(0, 1);
  g.lineTo(-0.72, 0);
  g.closePath();
  g.stroke();
};

/** One cliff, painted once: facets of rock from its edge at x = 0 out to x = -out, with crystals growing in it. The other cliff is turned round. */
function paintCliff(side: number, out: number, scale: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.ceil((out + 12) * scale);
  c.height = Math.round(LAP * scale);
  const g = c.getContext("2d")!;
  g.setTransform(side ? -scale : scale, 0, 0, scale, side ? 12 * scale : out * scale, 0);
  const luck = (i: number, col: number, salt: number) => wallShape((((i % CLIFF.ledges) + CLIFF.ledges) % CLIFF.ledges) * 13.7 + col * 5.3 + salt + side * 31);
  const edge = (i: number) => (i % 2 ? CLIFF.out * 0.25 : CLIFF.out + luck(i, 0, 101) * CLIFF.more);
  const at = (i: number, col: number): [number, number] => (col ? [-(col * 17 - 9) + (luck(i, col, 1) - 0.5) * 9, (i + (luck(i, col, 2) - 0.5) * 0.6) * CLIFF.step] : [edge(i), i * CLIFF.step]);
  const cols = Math.ceil((out + 12) / 17) + 1;
  g.lineJoin = "round";
  g.lineWidth = 0.35;
  for (let i = -2; i < CLIFF.ledges + 2; i++)
    for (let col = 0; col < cols; col++) {
      const [p, q, r, s1] = [at(i, col), at(i, col + 1), at(i + 1, col), at(i + 1, col + 1)];
      for (const [n, tri] of [[p, q, r], [q, r, s1]].entries()) {
        g.fillStyle = g.strokeStyle = STONE[Math.floor(luck(i, col, 7 + n * 3) * STONE.length)]!;
        g.beginPath();
        for (const [x, y] of tri) g.lineTo(x, y);
        g.closePath();
        g.fill();
        g.stroke();
      }
    }
  g.strokeStyle = "#d6e8ff";
  g.lineWidth = 0.7;
  g.beginPath();
  for (let i = -2; i < CLIFF.ledges + 2; i++) g.lineTo(edge(i), i * CLIFF.step);
  g.stroke();
  // Crystals in the rock, in threes. Never at the edge: those would look like something to grab.
  for (let i = 0; i < CLIFF.ledges; i++)
    for (let col = 1; col < cols; col++) {
      if (luck(i, col, 19) < 0.86) continue;
      const [x, y] = at(i, col);
      const hue = [HUES.pink, HUES.teal, HUES.violet, HUES.orange][Math.floor(luck(i, col, 23) * 4)]!;
      for (const wrap of [-LAP, 0, LAP]) {
        glow(g, x, y + wrap, 10, hue.a, 0.55);
        for (const [dx, tall, lean] of [[-2.6, 3.4, -0.5], [2.8, 3, 0.6], [0, 4.6, 0]] as const) {
          g.save();
          g.translate(x + dx, y + wrap - tall * 0.4);
          g.rotate(lean);
          g.scale(tall, tall);
          crystal(hue)(g);
          g.restore();
        }
      }
    }
  return c;
}

export function GrappleGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<GrappleSim | null>(null);
  const [score, setScore] = useState(0);
  const [height, setHeight] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [over, setOver] = useState(false);
  const [frozen, setFrozen] = useState(true);
  const [banner, setBanner] = useState<{ k: number; text: string; sub: string } | null>(null);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const sim = new GrappleSim(seed);
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters();
    const shake = new Shake();
    const tail = new Tail(420);
    const stopFit = fitCanvas(canvas);
    let pulse = 0;
    let lastMark = 0;
    let shownFrozen = true;
    let cliffs: { size: string; art: HTMLCanvasElement[] } = { size: "", art: [] };
    // The mist: solid at the bottom edge, gone at the top of its waves.
    const mist = ctx.createLinearGradient(0, H - 30, 0, H);
    mist.addColorStop(0, "#ff76b600");
    mist.addColorStop(0.45, "#ff76b699");
    mist.addColorStop(1, "#ff9ecb");

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "gem") {
          const hue = e.gold ? GOLD : PLAIN[sim.gemsTaken % PLAIN.length]!;
          fx.burst(e.x, e.y, e.gold ? 26 : 16, [hue.a, "#ffffff"], { speed: 56, shape: 1, size: 1.2 });
          fx.ring(e.x, e.y, e.gold ? 18 : 10, hue.a, 40, 0.8);
          floats.add(e.x, e.y - 6, `+${e.points}`, e.gold ? "#ffe27a" : "#ffffff", e.gold ? 8 : 6);
          if (e.gold) sfx.sparkle();
          else sfx.coin();
        } else if (e.kind === "snap") {
          fx.ring(e.x, e.y, 18, "#e0d2ff", 52, 0.9);
          pulse = 1;
          sfx.pop();
        } else if (e.kind === "crack") {
          fx.burst(e.x, e.y, 24, [HUES.orange.a, GOLD.a, "#ffffff"], { speed: 66, shape: 1, gravity: 90, size: 1.4 });
          shake.add(0.3);
          sfx.flip();
        } else if (e.kind === "bounce") {
          fx.burst(e.x, e.y, 8, ["#ffffff", HUES.blue.a], { speed: 32, size: 0.8 });
          sfx.tap();
        } else if (e.kind === "spike" || e.kind === "fall") {
          if (e.kind === "spike") fx.burst(e.x, e.y, 28, [HUES.ruby.a, "#ffffff"], { speed: 74, shape: 1, gravity: 40, size: 1.3 });
          shake.add(0.8);
          sfx.wrong();
          hurtFlash(worldRef.current);
          setLives(sim.lives);
          tail.clear();
        } else if (e.kind === "over") {
          setOver(true);
        }
      }
      if (sim.frozen !== shownFrozen) {
        shownFrozen = sim.frozen;
        setFrozen(sim.frozen);
      }
      const mark = Math.floor(sim.best / 300);
      if (mark > lastMark) {
        lastMark = mark;
        setBanner({ k: now, text: `${mark * 300} m`, sub: "Keep climbing" });
        sfx.levelUp();
      }
      setScore(sim.score);
      setHeight(Math.floor(sim.best));
      canvas.dataset.pilot = pilot(sim) ? "hold" : "free";
      canvas.dataset.frozen = sim.frozen ? "1" : "0";
      canvas.dataset.height = String(Math.floor(sim.best));

      tail.push(sim.x, sim.y, now);
      pulse = Math.max(0, pulse - dt * 4);

      const { scale, side: beside } = wideView(canvas, W, H);
      const [ox, oy] = shake.offset(dt, 2);
      const cam = sim.camY;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, (beside + ox) * scale, oy * scale);

      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const off = cam * FAR.pace;
      const first = Math.floor(off / FAR.step) - 1;
      for (const side of [0, 1]) {
        const edge = side ? W : 0;
        const into = side ? -1 : 1;
        ctx.beginPath();
        for (let i = first; i <= first + Math.ceil(H / FAR.step) + 3; i++) ctx.lineTo(edge + into * (i % 2 ? FAR.out * 0.25 : FAR.out + wallShape(i * 7 + side * 31) * FAR.more), i * FAR.step - off);
        ctx.strokeStyle = "rgba(150,194,255,0.35)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.lineTo(edge - into * 4, H + 40);
        ctx.lineTo(edge - into * 4, -40);
        ctx.fillStyle = "#1f52d4";
        ctx.fill();
      }
      const size = `${canvas.width}x${canvas.height}`;
      if (cliffs.size !== size) cliffs = { size, art: [0, 1].map((side) => paintCliff(side, beside + 4, scale)) };
      const from = -((((cam * CLIFF.pace) % LAP) + LAP) % LAP);
      cliffs.art.forEach((art, side) => {
        for (let y = from; y < H + 4; y += LAP) paste(ctx, art, side ? W - 12 : -beside - 4, y);
      });
      ctx.save();
      ctx.translate(0, -cam);

      // A line across the shaft every 100 m.
      ctx.font = "750 4.4px Bricolage Grotesque, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let m = Math.max(1, Math.floor((START_Y - PR - (cam + H)) / 100)); m * 100 <= START_Y - PR - cam + 100; m++) {
        const y = START_Y - PR - m * 100;
        ctx.strokeStyle = "rgba(200,222,255,0.55)";
        ctx.lineWidth = 0.4;
        ctx.setLineDash([2.4, 2.4]);
        ctx.beginPath();
        ctx.moveTo(12, y);
        ctx.lineTo(W - 12, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#e6efff";
        ctx.fillText(`${m * 100} m`, 13, y - 3.6);
      }
      if (sim.floor || cam + H > START_Y) {
        ctx.fillStyle = HUES.blue.mid;
        roundRect(ctx, -beside - 4, START_Y, W + beside * 2 + 8, 40, 3);
        ctx.fill();
        ctx.fillStyle = HUES.blue.b;
        roundRect(ctx, -beside - 4, START_Y, W + beside * 2 + 8, 7, 3);
        ctx.fill();
        ctx.fillStyle = "#b8d3ff";
        roundRect(ctx, -beside - 4, START_Y, W + beside * 2 + 8, 1.1, 0.5);
        ctx.fill();
      }

      for (const sp of sim.shaft.spikes) {
        if (sp.y < cam - 10 || sp.y > cam + H + 10) continue;
        glow(ctx, sp.x, sp.y, sp.r * 2.7, HUES.ruby.a, 0.75);
        spikes(ctx, sp.x, sp.y, sp.r * 1.35, HUES.ruby, now / 1500 + sp.x, 9);
      }
      sim.shaft.gems.forEach((g, i) => {
        if (sim.taken.has(i) || g.y < cam - 10 || g.y > cam + H + 10) return;
        const y = g.y + Math.sin(now / 400 + i) * 0.8;
        const hue = g.gold ? GOLD : PLAIN[i % PLAIN.length]!;
        if (g.gold) sunglow(ctx, g.x, y, 10, hue.a, 0.8);
        else glow(ctx, g.x, y, 7.5, hue.a, 0.75);
        gem(ctx, g.x, y, g.gold ? 3.9 : 3.1, hue, Math.sin(now / 520 + i) * 0.2);
      });

      // Crystals to hook on to. The one a press would grab has a ring turning round it and a dotted line to you.
      const tgt = sim.rope === null && !sim.spent ? sim.target() : -1;
      sim.shaft.anchors.forEach((an, i) => {
        if (an.y < cam - 12 || an.y > cam + H + 12 || sim.broken.has(i)) return;
        const p = anchorPos(an, sim.t);
        const hue = ANCHOR[an.kind];
        const held = sim.rope === i;
        if (an.kind === "drift") {
          ctx.strokeStyle = "rgba(120,236,184,0.45)";
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(Math.max(8, an.x - an.amp), an.y);
          ctx.lineTo(Math.min(92, an.x + an.amp), an.y);
          ctx.stroke();
        }
        if (i === tgt) {
          ctx.strokeStyle = "rgba(255,255,255,0.55)";
          ctx.lineWidth = 0.7;
          ctx.setLineDash([0.1, 2.6]);
          ctx.lineDashOffset = now / 90;
          ctx.beginPath();
          ctx.moveTo(sim.x, sim.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        const wobble = an.kind === "brittle" && held ? Math.sin(now / 20) * 0.7 * (sim.crack / BRITTLE_T) : 0;
        glow(ctx, p.x, p.y, held ? 15 : 10.5, hue.a, held ? 1 : 0.7);
        if (i === tgt || held) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(now / 700);
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = held ? 1.2 : 0.9;
          ctx.setLineDash([3.4, 1.85]);
          ctx.beginPath();
          ctx.arc(0, 0, 6.7 + Math.sin(now / 120) * 0.35, 0, TAU);
          ctx.stroke();
          ctx.restore();
        }
        stamp(ctx, `grapple${an.kind}`, p.x + wobble, p.y, held ? 5.2 : 4.5, crystal(hue), 1.1, Math.sin(now / 900 + i) * 0.12);
        if (an.kind === "brittle") {
          // Cracked from the start, and more so the longer you hang there.
          ctx.strokeStyle = HUES.orange.lo;
          ctx.lineWidth = 0.55;
          ctx.beginPath();
          ctx.moveTo(p.x + wobble - 1.4, p.y - 2.6);
          ctx.lineTo(p.x + wobble + 0.3, p.y - 0.8);
          ctx.lineTo(p.x + wobble - 0.8, p.y + 0.8);
          ctx.lineTo(p.x + wobble + 0.7, p.y + 2.6);
          ctx.stroke();
        }
      });

      // The tether: a beam with light running up it.
      if (sim.rope !== null) {
        const p = anchorPos(sim.shaft.anchors[sim.rope]!, sim.t);
        const line = (color: string, width: number) => {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(sim.x, sim.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        };
        line("rgba(190,156,255,0.5)", 3.4);
        line("#e9deff", 1.3);
        ctx.setLineDash([0.1, 6]);
        ctx.lineDashOffset = -now / 22;
        line("#ffffff", 2.4);
        ctx.setLineDash([]);
      }

      tail.draw(ctx, "#ff8a3a", PR * 1.35, 0.7);
      tail.draw(ctx, "#ffd76a", PR * 0.8, 0.95);
      const blink = sim.invuln > 0 ? 0.55 + 0.45 * Math.sin(now / 50) : 1;
      if (!sim.over) {
        ctx.globalAlpha = blink;
        sunglow(ctx, sim.x, sim.y, PR * (4.6 + pulse * 2), "#ffc24d", 0.95);
        ctx.save();
        ctx.translate(sim.x, sim.y);
        ctx.rotate(now / 1100);
        ctx.strokeStyle = "#ffeeb8";
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const at = (i / 8) * TAU;
          const far = PR * (i % 2 ? 1.95 : 2.35) * (1 + pulse * 0.3);
          ctx.moveTo(Math.cos(at) * PR * 1.55, Math.sin(at) * PR * 1.55);
          ctx.lineTo(Math.cos(at) * far, Math.sin(at) * far);
        }
        ctx.stroke();
        ctx.restore();
        orb(ctx, sim.x, sim.y, PR * (1.12 + pulse * 0.25), GOLD);
        ctx.globalAlpha = 1;
      }

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      ctx.restore();

      // The mist follows you up: higher and thicker the faster it climbs.
      const push = Math.min(1, sim.rise / 10);
      ctx.fillStyle = mist;
      for (let layer = 0; layer < 2; layer++) {
        ctx.save();
        ctx.translate(0, 13 - push * 12 - layer * 4);
        ctx.globalAlpha = layer ? 0.55 : 0.85;
        ctx.beginPath();
        ctx.moveTo(-beside - 6, H + 16);
        for (let x = -beside - 6; x <= W + beside + 4; x += 4) ctx.lineTo(x, H - 20 + Math.sin(x / (9 + layer * 5) + now / (900 - layer * 260)) * 2.6);
        ctx.strokeStyle = "rgba(255,214,234,0.8)";
        ctx.lineWidth = 0.6;
        ctx.stroke();
        ctx.lineTo(W + beside + 4, H + 16);
        ctx.fill();
        ctx.restore();
      }
      return !sim.over || fx.count > 0 || shake.t > 0;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [seed]);

  const press = () => {
    const sim = simRef.current;
    if (!sim || sim.over) return;
    const ev = sim.press();
    if (ev.some((e) => e.kind === "attach")) sfx.whoosh();
  };
  const release = () => simRef.current?.releaseHold();

  useEffect(() => {
    const isKey = (key: string) => key === " " || key === "ArrowUp" || key === "Enter";
    const down = (e: KeyboardEvent) => {
      if (!isKey(e.key)) return;
      e.preventDefault();
      if (!e.repeat) press();
    };
    const up = (e: KeyboardEvent) => {
      if (!isKey(e.key)) return;
      e.preventDefault();
      release();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      onFinish({ score: sim.score, rounds: [{ points: sim.score, quality: Math.min(1, sim.best / 2400) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1400);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={a.game} data-testid="grapple">
      <GameHud
        round={height}
        label="Metres"
        prompt={over ? <span className={a.bad}>Out of lives</span> : height < 60 ? "Hold to grab, let go" : "Keep climbing"}
        score={score}
        lives={{ left: lives, total: LIVES }}
      />
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          e.preventDefault();
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            /* synthetic events */
          }
          press();
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div ref={worldRef} className={`${k.stage} ${a.field} ${a.world} ${s.shaft}`}>
          {/* The light changes as you climb. */}
          <span className={s.high} style={{ opacity: Math.min(1, height / 1800) }} aria-hidden />
          <div className={a.inner}>
            <canvas ref={canvasRef} className={`${a.canvas} ${a.wide}`} data-testid="grapple-field" aria-label="Grapple. Hold to tether to the nearest crystal above you, let go to fly." />
          </div>
          {banner && !over && (
            <div key={banner.k} className={a.banner}>
              <b>{banner.text}</b>
              <small>{banner.sub}</small>
            </div>
          )}
          {frozen && !over && <span className={a.tapHint}>Hold to grab the crystal</span>}
        </div>
      </div>
      <p className={k.hint}>
        The tether pulls you up and lets go at the crystal. Orange crystals crack.<span className={k.keys}> On a keyboard: hold Space.</span>
      </p>
    </div>
  );
}
