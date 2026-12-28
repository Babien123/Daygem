"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { HUES } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { fitCanvas, Floaters, glow, orb, Particles, Shake, slab, stamp, sunglow } from "@/games/kit/arcade";
import { hurtFlash, runLoop } from "@/games/kit/arcade-loop";
import a from "@/games/kit/ArcadeField.module.css";
import k from "@/games/kit/Stage.module.css";
import { Tail } from "@/games/kit/tail";
import type { GameViewProps } from "@/platform/types";
import { CX, CY, createObjects, LANES, OrbitSim, scoreOrbit, SLOT, SPARK_POINTS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Orbit.module.css";
import { Space } from "./Space";

const TAU = Math.PI * 2;
const GOLD = HUES.gold;
const polar = (r: number, at: number): [number, number] => [CX + Math.cos(at - Math.PI / 2) * r, CY + Math.sin(at - Math.PI / 2) * r];

/** A four-pointed star with a lit half, drawn once and stamped. */
function star(g: CanvasRenderingContext2D) {
  const half = (color: string, from: number, to: number) => {
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(0, 0);
    for (let i = from; i <= to; i++) g.lineTo(Math.cos((i * Math.PI) / 4) * (i % 2 ? 0.36 : 1), Math.sin((i * Math.PI) / 4) * (i % 2 ? 0.36 : 1));
    g.fill();
  };
  half(GOLD.a, 0, 8);
  for (let i = 0; i < 8; i += 2) half("#ffe9a0", i, i + 1);
  g.fillStyle = "#ffffff";
  g.beginPath();
  g.arc(0, 0, 0.2, 0, TAU);
  g.fill();
}

export function OrbitGame({ seed, onFinish }: GameViewProps) {
  const objs = useMemo(() => createObjects(seed), [seed]);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const simRef = useRef<OrbitSim | null>(null);
  const [score, setScore] = useState(0);
  const [laps, setLaps] = useState(0);
  const [over, setOver] = useState(false);
  const [chain, setChain] = useState(0);
  const hopAt = useRef(-1e9);
  const finished = useRef(false);
  const gameStart = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    // Fresh copies so a replay starts with every spark back in place.
    const sim = new OrbitSim(objs.map((o) => ({ ...o })));
    simRef.current = sim;
    gameStart.current = performance.now();
    const fx = new Particles();
    const floats = new Floaters(0);
    const shake = new Shake();
    const stopFit = fitCanvas(canvas);
    const tail = new Tail(480);
    // Rings that run outward on a lap or a crash.
    const waves: { r: number; life: number; color: string }[] = [];
    let prevA = 0;
    let lastSpark = -1e9;
    let chainN = 0;
    let flare = 0;
    let pulse = 0;
    let hopSeen = hopAt.current;

    const stopLoop = runLoop((dt, now) => {
      for (const e of sim.step(dt)) {
        if (e.kind === "spark") {
          const [x, y] = polar(LANES[e.obj.lane], e.obj.slot * SLOT);
          chainN = now - lastSpark < 1400 ? chainN + 1 : 1;
          lastSpark = now;
          pulse = 1;
          setChain(chainN);
          fx.burst(x, y, 12 + Math.min(12, chainN * 2), ["#ffe27a", "#ffffff", GOLD.a], { speed: 44, size: 1, shape: 1 });
          floats.add(x, y - 5, `+${SPARK_POINTS}`, chainN >= 3 ? "#ffd84d" : "#ffffff", Math.min(8.4, 5 + chainN * 0.5));
          sfx.hit(sim.sparks);
          setScore(scoreOrbit(sim.sparks, sim.laps));
        } else if (e.kind === "lap") {
          setLaps(e.laps);
          setScore(scoreOrbit(sim.sparks, sim.laps));
          floats.add(CX, CY - 15, "Lap +25", "#ffffff", 8);
          fx.ring(CX, CY, 30, HUES.pink.a, 74, 1.1);
          waves.push({ r: 12, life: 1, color: "#ffc0dc" });
          flare = 1;
          sfx.levelUp();
        } else {
          const [x, y] = polar(sim.radius, sim.a);
          fx.burst(x, y, 40, ["#ffffff", HUES.ice.a, HUES.ruby.a], { speed: 82, size: 1.4, shape: 1 });
          waves.push({ r: sim.radius, life: 1, color: HUES.ruby.a });
          chainN = 0;
          setChain(0);
          shake.add(1);
          hurtFlash(fieldRef.current);
          sfx.thud();
          setOver(true);
        }
      }
      if (hopAt.current !== hopSeen) {
        hopSeen = hopAt.current;
        const [hx, hy] = polar(sim.radius, sim.a);
        fx.burst(hx, hy, 7, ["#ffffff", HUES.ice.a], { speed: 26, size: 0.9 });
      }
      if (!sim.over) {
        const other = (1 - sim.effectiveLane) as 0 | 1;
        for (let n = Math.floor(prevA / SLOT); n <= Math.floor(sim.a / SLOT) + 1; n++) {
          const ang = n * SLOT;
          if (ang <= prevA || ang > sim.a) continue;
          if (sim.objs.some((o) => o.slot === n && o.kind === "block" && o.lane === other) && now - hopAt.current < 280) {
            const [nx, ny] = polar(LANES[other], ang);
            fx.burst(nx, ny, 10, ["#ffffff", HUES.ice.a], { speed: 40, size: 0.9 });
            floats.add(nx, ny - 5, "Close!", "#a8ecff", 6);
          }
        }
      }
      prevA = sim.a;
      const block = sim.objs.find((o) => o.kind === "block" && o.slot * SLOT > sim.a - 0.12);
      canvas.dataset.a = sim.a.toFixed(3);
      canvas.dataset.lane = String(sim.lane);
      // For automated playtests: the lane that is free where the next block lies, once it is close.
      canvas.dataset.need = block && block.slot * SLOT - sim.a < 0.75 ? String(1 - block.lane) : "";

      const scale = canvas.width / 100;
      const [ox, oy] = shake.offset(dt, 2.4);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);

      // The sun in the middle, with rays that turn. It flares on every lap and carries the count.
      const beat = 1 + Math.sin(now / 260) * 0.025 + flare * 0.24;
      flare = Math.max(0, flare - dt * 2.2);
      glow(ctx, CX, CY, 25 * beat, HUES.pink.a, 0.9);
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(now / 3600);
      ctx.strokeStyle = "#ffc0dc";
      ctx.lineCap = "round";
      ctx.lineWidth = 0.7;
      ctx.globalAlpha = 0.85;
      for (let i = 0; i < 24; i++) {
        ctx.rotate(TAU / 24);
        ctx.beginPath();
        ctx.moveTo(0, -13.6 * beat);
        ctx.lineTo(0, -(i % 2 ? 15.4 : 16.8) * beat);
        ctx.stroke();
      }
      ctx.restore();
      orb(ctx, CX, CY, 11.6 * beat, HUES.pink);
      if (sim.laps > 0) {
        ctx.font = `850 ${11 * beat}px Bricolage Grotesque, system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#8c1358";
        ctx.fillText(String(sim.laps), CX, CY + 1.6);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(String(sim.laps), CX, CY + 0.8);
      }

      // How far round the lap is: gold along the rim.
      if (!sim.over) {
        const part = sim.a % TAU;
        ctx.lineCap = "round";
        ctx.lineWidth = 1.7;
        ctx.strokeStyle = GOLD.a;
        ctx.beginPath();
        ctx.arc(CX, CY, 45, -Math.PI / 2, -Math.PI / 2 + part);
        ctx.stroke();
        const [lx, ly] = polar(45, part);
        sunglow(ctx, lx, ly, 5, "#ffe27a", 0.9);
      }
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i]!;
        w.life -= dt * 1.6;
        w.r += dt * 55;
        if (w.life <= 0) {
          waves.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = w.life;
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 2.2 * w.life + 0.3;
        ctx.beginPath();
        ctx.arc(CX, CY, w.r, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Objects within the next lap.
      const from = Math.floor(sim.a / SLOT) - 1;
      const to = from + Math.floor((TAU - 0.35) / SLOT);
      for (const o of sim.objs) {
        if (o.slot < from) continue;
        if (o.slot > to) break;
        if (o.taken) continue;
        const ang = o.slot * SLOT;
        const ahead = ang - sim.a;
        const fade = ahead > Math.PI * 1.6 ? Math.max(0, 1 - (ahead - Math.PI * 1.6) / 0.35) : 1;
        const [x, y] = polar(LANES[o.lane], ang);
        ctx.globalAlpha = fade;
        if (o.kind === "block") {
          glow(ctx, x, y, 8.5, HUES.ruby.a, 0.8);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(ang);
          ctx.scale(0.4 + fade * 0.6, 0.4 + fade * 0.6);
          slab(ctx, -3.8, -3.2, 7.6, 6.6, 1.5, HUES.ruby, 1.2);
          ctx.fillStyle = "rgba(255,255,255,0.75)";
          ctx.beginPath();
          ctx.roundRect(-2.6, -2.3, 3.4, 0.9, 0.45);
          ctx.fill();
          ctx.restore();
        } else {
          const size = 2.9 + Math.sin(now / 180 + o.slot) * 0.3;
          sunglow(ctx, x, y, 7, "#ffc845", 0.85);
          stamp(ctx, "orbit-star", x, y, size, star, 1.1, now / 900 + o.slot);
        }
        ctx.globalAlpha = 1;
      }

      // The comet.
      if (!sim.over) {
        const [x, y] = polar(sim.radius, sim.a);
        tail.push(x, y, now);
        tail.draw(ctx, HUES.ice.a, 2.7, 0.75);
        tail.draw(ctx, "#ffffff", 1.25, 0.9);
        glow(ctx, x, y, 9.5 + pulse * 3, "#8fe6ff", 1);
        orb(ctx, x, y, 3.1 + pulse * 0.7, HUES.ice);
      }
      pulse = Math.max(0, pulse - dt * 5);
      fx.update(dt);
      fx.draw(ctx);
      floats.update(dt);
      floats.draw(ctx);
      return !sim.over || fx.count > 0 || waves.length > 0 || shake.t > 0;
    });
    return () => {
      stopLoop();
      stopFit();
    };
  }, [objs]);

  // A chain ends once the gap between sparks gets too long.
  useEffect(() => {
    if (chain === 0) return;
    const id = window.setTimeout(() => setChain(0), 1400);
    return () => window.clearTimeout(id);
  }, [chain]);

  const hop = () => {
    if (!simRef.current || simRef.current.over) return;
    simRef.current.toggle();
    hopAt.current = performance.now();
    sfx.flip();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        if (!e.repeat) hop();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const sim = simRef.current!;
      const pts = scoreOrbit(sim.sparks, sim.laps);
      onFinish({ score: pts, rounds: [{ points: pts, quality: Math.min(1, sim.laps / 15) }], durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1700);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  return (
    <div className={a.game}>
      <GameHud
        round={laps}
        label="Laps"
        prompt={over ? <span className={a.bad}>Crashed</span> : chain >= 3 ? <span className={a.good}>Chain ×{chain}</span> : laps === 0 ? "Tap to switch lanes" : "Faster now…"}
        score={score}
      />
      <div
        className={`${a.room} ${s.room}`}
        onPointerDown={(e) => {
          e.preventDefault();
          hop();
        }}
      >
        <div ref={fieldRef} className={`${k.stage} ${a.field} ${a.world} ${s.space}`}>
          <div className={a.inner}>
            <Space />
          </div>
          <div className={`${a.inner} ${s.disc}`}>
            <canvas ref={canvasRef} className={a.canvas} data-testid="orbit-field" aria-label="Orbit. Tap anywhere to hop between the inner and outer lane." />
          </div>
        </div>
      </div>
      <p className={k.hint}>
        Dodge the red blocks, grab the gold stars: 10 each, 25 a lap.<span className={k.keys}> On a keyboard: Space.</span>
      </p>
    </div>
  );
}
