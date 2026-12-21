"use client";

import { useEffect, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { drawGem, fitCanvas, Floaters, GEM_COLORS, Particles, Shake } from "@/games/kit/arcade";
import { hurtFlash, runLoop } from "@/games/kit/arcade-loop";
import type { GameViewProps } from "@/platform/types";
import { anchorPos, BRITTLE_T, GrappleSim, H, LIVES, pilot, PR, START_Y, W } from "./logic";
import { sfx } from "@/platform/sfx";
import a from "@/games/kit/ArcadeField.module.css";

/** Plain gems never use gold, so a gold gem always stands out. */
const PLAIN = GEM_COLORS.filter((c) => c !== "#f3cf6a");

const ANCHOR_COL = { plain: "#a497ff", brittle: "#ef8a6b", drift: "#5fd0b0" } as const;

/** Seeded-looking but static crystal walls along both sides, drawn with parallax. */
function wallShape(i: number) {
  const s = Math.sin(i * 12.9898) * 43758.5453;
  return s - Math.floor(s);
}

export function GrappleGame({ seed, onFinish }: GameViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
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
    const trail: { x: number; y: number }[] = [];
    const stopFit = fitCanvas(canvas);
    let pulse = 0;
    let red = 0;
    let lastMark = 0;
    let shownFrozen = true;

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "gem") {
          const col = e.gold ? "#f3cf6a" : PLAIN[sim.gemsTaken % PLAIN.length]!;
          fx.burst(e.x, e.y, e.gold ? 22 : 12, [col, "#ffffff"], { speed: 50, shape: 1, size: 0.9 });
          floats.add(e.x, e.y - 6, `+${e.points}`, e.gold ? "#f3cf6a" : "#ffffff", e.gold ? 6 : 4.6);
          if (e.gold) sfx.sparkle();
          else sfx.coin();
        } else if (e.kind === "snap") {
          fx.ring(e.x, e.y, 14, "#d8d0ff", 40, 0.6);
          pulse = 1;
          sfx.pop();
        } else if (e.kind === "crack") {
          fx.burst(e.x, e.y, 18, ["#ef8a6b", "#f3cf6a", "#ffffff"], { speed: 60, shape: 1, gravity: 90, size: 1.1 });
          shake.add(0.3);
          sfx.flip();
        } else if (e.kind === "bounce") {
          fx.burst(e.x, e.y, 5, "#c9c1ff", { speed: 25, size: 0.6 });
          sfx.tap();
        } else if (e.kind === "spike" || e.kind === "fall") {
          if (e.kind === "spike") fx.burst(e.x, e.y, 26, ["#ef6b6b", "#ffffff"], { speed: 70, shape: 1, gravity: 40 });
          shake.add(0.8);
          red = 1;
          sfx.wrong();
          hurtFlash(fieldRef.current);
          setLives(sim.lives);
          trail.length = 0;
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

      trail.push({ x: sim.x, y: sim.y });
      if (trail.length > 14) trail.shift();
      pulse = Math.max(0, pulse - dt * 4);

      const sx = canvas.width / W;
      const sy = canvas.height / H;
      const [ox, oy] = shake.offset(dt, 2);
      const cam = sim.camY;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const alt = Math.min(1, sim.best / 3000);
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, alt > 0.5 ? "#141a2e" : "#151226");
      bg.addColorStop(1, "#07060b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(sx, 0, 0, sy, ox * sx, oy * sy);

      // Parallax crystal walls.
      for (const side of [0, 1]) {
        for (let layer = 0; layer < 2; layer++) {
          const par = layer ? 0.75 : 0.4;
          const off = cam * par;
          const i0 = Math.floor(off / 16) - 1;
          ctx.fillStyle = layer ? "rgba(36,30,62,0.95)" : "rgba(24,20,42,0.9)";
          for (let i = i0; i < i0 + 12; i++) {
            const r = wallShape(i * 7 + side * 31 + layer * 101);
            const y = i * 16 - off;
            const depth = (layer ? 5 : 9) + r * (layer ? 6 : 8);
            const x0 = side ? W : 0;
            const dir = side ? -1 : 1;
            ctx.beginPath();
            ctx.moveTo(x0, y - 2);
            ctx.lineTo(x0 + dir * depth, y + 8 + r * 4);
            ctx.lineTo(x0, y + 18);
            ctx.closePath();
            ctx.fill();
          }
        }
      }
      ctx.save();
      ctx.translate(0, -cam);

      // Height marks every 100 m.
      ctx.font = "700 3px Bricolage Grotesque, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      for (let m = Math.max(1, Math.floor((START_Y - PR - (cam + H)) / 100)); m * 100 <= START_Y - PR - cam + 100; m++) {
        const y = START_Y - PR - m * 100;
        ctx.fillStyle = "rgba(244,241,255,0.06)";
        ctx.fillRect(0, y - 0.15, W, 0.3);
        ctx.fillStyle = "rgba(244,241,255,0.28)";
        ctx.fillText(`${m * 100} m`, 2, y - 2.2);
      }
      if (sim.floor || cam + H > START_Y) {
        ctx.fillStyle = "#2a2446";
        ctx.fillRect(0, START_Y, W, 30);
        ctx.fillStyle = "#a497ff";
        ctx.fillRect(0, START_Y, W, 0.6);
      }

      // Shards.
      for (const s of sim.shaft.spikes) {
        if (s.y < cam - 10 || s.y > cam + H + 10) continue;
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.shadowColor = "#ef6b6b";
        ctx.shadowBlur = 6;
        for (let k = 0; k < 5; k++) {
          ctx.rotate((Math.PI * 2) / 5);
          ctx.fillStyle = k % 2 ? "#b8463e" : "#ef6b6b";
          ctx.beginPath();
          ctx.moveTo(-s.r * 0.35, 0);
          ctx.lineTo(0, -s.r * 1.25);
          ctx.lineTo(s.r * 0.35, 0);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#3a1c1f";
        ctx.beginPath();
        ctx.arc(0, 0, s.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Gems.
      sim.shaft.gems.forEach((g, i) => {
        if (sim.taken.has(i) || g.y < cam - 10 || g.y > cam + H + 10) return;
        const bob = Math.sin(now / 400 + i) * 0.8;
        ctx.shadowColor = g.gold ? "#f3cf6a" : "#a497ff";
        ctx.shadowBlur = 8;
        drawGem(ctx, g.x, g.y + bob, g.gold ? 3 : 2.4, g.gold ? "#f3cf6a" : PLAIN[i % PLAIN.length]!);
        ctx.shadowBlur = 0;
      });

      // Anchors.
      const tgt = sim.rope === null && !sim.spent ? sim.target() : -1;
      sim.shaft.anchors.forEach((an, i) => {
        if (an.y < cam - 10 || an.y > cam + H + 10 || sim.broken.has(i)) return;
        const p = anchorPos(an, sim.t);
        const col = ANCHOR_COL[an.kind];
        if (an.kind === "drift") {
          ctx.strokeStyle = "rgba(95,208,176,0.15)";
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.moveTo(Math.max(8, an.x - an.amp), an.y);
          ctx.lineTo(Math.min(92, an.x + an.amp), an.y);
          ctx.stroke();
        }
        if (i === tgt) {
          const r = 5 + Math.sin(now / 120) * 0.8;
          ctx.strokeStyle = "rgba(244,241,255,0.55)";
          ctx.lineWidth = 0.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        let shakeX = 0;
        if (an.kind === "brittle" && sim.rope === i) shakeX = Math.sin(now / 20) * 0.5 * (sim.crack / BRITTLE_T);
        // A hexagonal crystal ring with a bright core: something to hook on to.
        const cx = p.x + shakeX;
        ctx.shadowColor = col;
        ctx.shadowBlur = i === sim.rope ? 14 : 7;
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const t = (k / 6) * Math.PI * 2 + Math.PI / 6;
          ctx.lineTo(cx + Math.cos(t) * 2.8, p.y + Math.sin(t) * 2.8);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#f4f1ff";
        ctx.beginPath();
        ctx.arc(cx, p.y, 0.9, 0, Math.PI * 2);
        ctx.fill();
        if (an.kind === "brittle") {
          ctx.strokeStyle = "rgba(255,230,200,0.8)";
          ctx.lineWidth = 0.35;
          ctx.beginPath();
          ctx.moveTo(cx - 2.2, p.y - 1.4);
          ctx.lineTo(cx - 1, p.y - 0.2);
          ctx.lineTo(cx - 1.6, p.y + 1.6);
          ctx.moveTo(cx + 2.4, p.y + 0.6);
          ctx.lineTo(cx + 1.2, p.y + 0.2);
          ctx.stroke();
        }
      });

      // Tether.
      if (sim.rope !== null) {
        const p = anchorPos(sim.shaft.anchors[sim.rope]!, sim.t);
        ctx.strokeStyle = "rgba(216,208,255,0.9)";
        ctx.lineWidth = 0.7;
        ctx.shadowColor = "#a497ff";
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.moveTo(sim.x, sim.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
      // Player: a comet of light.
      for (let i = 0; i < trail.length; i++) {
        const t = trail[i]!;
        ctx.globalAlpha = (i / trail.length) * 0.35;
        ctx.fillStyle = "#c9c1ff";
        ctx.beginPath();
        ctx.arc(t.x, t.y, PR * (0.4 + (i / trail.length) * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = sim.invuln > 0 ? 0.5 + 0.5 * Math.sin(now / 50) : 1;
      ctx.shadowColor = "#ffffff";
      ctx.shadowBlur = 12 + pulse * 10;
      ctx.fillStyle = "#f4f1ff";
      ctx.beginPath();
      ctx.arc(sim.x, sim.y, PR * (1 + pulse * 0.25), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#a497ff";
      ctx.beginPath();
      ctx.arc(sim.x - 0.7, sim.y - 0.7, PR * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      ctx.restore();

      // The rising mist at the bottom: brighter when it climbs faster.
      const mist = ctx.createLinearGradient(0, H - 26, 0, H);
      const k = Math.min(1, sim.rise / 10);
      mist.addColorStop(0, "rgba(240,143,184,0)");
      mist.addColorStop(1, `rgba(240,143,184,${0.12 + k * 0.28})`);
      ctx.fillStyle = mist;
      ctx.fillRect(0, H - 26, W, 26);
      if (red > 0) {
        red = Math.max(0, red - dt * 3);
        ctx.fillStyle = `rgba(239,107,107,${red * 0.2})`;
        ctx.fillRect(0, 0, W, H);
      }
      return !sim.over || fx.count > 0;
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
    const isKey = (k: string) => k === " " || k === "ArrowUp" || k === "Enter";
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
      <GameHud round={height} label="Metres" prompt={over ? <span className={a.bad}>Out of lives</span> : height < 60 ? "Hold to grab, let go to fly" : "Keep climbing"} score={score} timer={null} />
      <div className={a.lives} aria-label={`${lives} lives left`}>
        {Array.from({ length: LIVES }, (_, i) => (
          <span key={i} className={a.life} data-on={i < lives} />
        ))}
      </div>
      <div
        ref={fieldRef}
        className={a.field}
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
        <canvas ref={canvasRef} className={a.canvas} data-testid="grapple-field" aria-label="Grapple. Hold to tether to the nearest crystal above you, let go to fly." />
        {banner && (
          <div key={banner.k} className={a.banner}>
            <b>{banner.text}</b>
            <small>{banner.sub}</small>
          </div>
        )}
        {frozen && !over && <span className={a.tapHint}>Hold to grab the crystal</span>}
      </div>
      <p className={a.hint}>The tether pulls you up and lets go at the crystal. Amber crystals crack.</p>
    </div>
  );
}
