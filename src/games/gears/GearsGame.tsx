"use client";

import { type CSSProperties, useCallback, useEffect, useMemo } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import q from "@/games/kit/spatial-quiz.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, beltLines, createRounds, gearPath, type Option, PULLEY, type Round, ROUNDS, scoreAnswer, TIP } from "./logic";
import s from "./Gears.module.css";

const LABEL: Record<Option, [string, string]> = {
  cw: ["↻", "Clockwise"],
  ccw: ["↺", "Anticlockwise"],
  jam: ["✕", "Jammed"],
  still: ["‖", "Stays still"],
  "cw-fast": ["↻", "Clockwise, faster"],
  "cw-slow": ["↻", "Clockwise, slower"],
  "ccw-fast": ["↺", "Anticlockwise, faster"],
  "ccw-slow": ["↺", "Anticlockwise, slower"],
};

function explain(r: Round): string {
  if (r.kind === "jam") return "A ring of gears with an odd number of meshes can't turn at all: the whole train locks.";
  if (r.kind === "still") return "The gold gear never touches the train, so nothing drives it.";
  const t = r.gears[r.target]!;
  const d = r.gears[r.driver]!;
  if (r.kind === "speed") return `Only the end gears matter for speed: ${t.teeth} teeth against the motor's ${d.teeth}, so it turns ${t.teeth < d.teeth ? "faster" : "slower"}.`;
  if (r.links.some((l) => l.kind === "cross")) return "Each mesh flips the direction, and so does a crossed belt. An open belt keeps it.";
  if (r.links.some((l) => l.kind === "belt")) return "Each mesh flips the direction. An open belt keeps it.";
  return "Each mesh flips the direction: count the steps from the motor.";
}

/** Curved arrow around the motor gear showing its direction. */
function MotorArrow({ g, dir }: { g: Round["gears"][number]; dir: 1 | -1 }) {
  const R = g.r + TIP + 4.5;
  const a0 = -150;
  const a1 = -40;
  const P = (a: number) => [g.x + Math.cos((a * Math.PI) / 180) * R, g.y + Math.sin((a * Math.PI) / 180) * R] as const;
  const [sx, sy] = P(dir > 0 ? a0 : a1);
  const [ex, ey] = P(dir > 0 ? a1 : a0);
  const endA = ((dir > 0 ? a1 : a0) * Math.PI) / 180;
  // Tangent at the end, pointing along the motion.
  const tx = -Math.sin(endA) * dir;
  const ty = Math.cos(endA) * dir;
  const nx = Math.cos(endA);
  const ny = Math.sin(endA);
  const head = `${ex + tx * 5},${ey + ty * 5} ${ex + nx * 3.4},${ey + ny * 3.4} ${ex - nx * 3.4},${ey - ny * 3.4}`;
  return (
    <g className={s.arrow} aria-hidden>
      <path d={`M${sx} ${sy} A${R} ${R} 0 0 ${dir > 0 ? 1 : 0} ${ex} ${ey}`} />
      <polygon points={head} />
    </g>
  );
}

/** A viewBox hugging the train (10:7, never tighter than 120 wide), so small trains still fill the stage. */
function fitBox(r: Round): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const g of r.gears) {
    const m = g.r + TIP + 8;
    x0 = Math.min(x0, g.x - m); y0 = Math.min(y0, g.y - m); x1 = Math.max(x1, g.x + m); y1 = Math.max(y1, g.y + m);
  }
  let w = Math.max(120, x1 - x0);
  let h = y1 - y0;
  if (w / h < 10 / 7) w = (h * 10) / 7;
  else h = (w * 7) / 10;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return [cx - w / 2, cy - h / 2, w, h];
}

function Train({ r, reveal }: { r: Round; reveal: boolean }) {
  const paths = useMemo(() => r.gears.map((g) => gearPath(g.teeth)), [r]);
  const box = useMemo(() => fitBox(r), [r]);
  return (
    <svg viewBox={box.map((v) => v.toFixed(1)).join(" ")} className={s.svg} data-jam={(reveal && r.jammed) || undefined} role="img" aria-label="A train of gears">
      <g className={s.train}>
        {r.gears.map((g, i) => {
          const spin = reveal && r.dirs[i] !== 0;
          const style = spin ? ({ "--dur": `${(5 / r.speeds[i]!).toFixed(2)}s`, animationDirection: r.dirs[i]! > 0 ? "normal" : "reverse" } as CSSProperties) : undefined;
          const role = i === r.driver ? "driver" : i === r.target ? "target" : "idle";
          return (
            <g key={i} transform={`translate(${g.x} ${g.y})`} className={s.gear} data-role={role} style={{ animationDelay: `${i * 40}ms` }}>
              <g className={spin ? s.spin : undefined} style={style}>
                <g transform={`rotate(${r.phases[i]!.toFixed(1)})`}>
                  <path d={paths[i]} className={s.body} />
                  <circle r={g.r * 0.62} className={s.inner} />
                  {[0, 120, 240].map((a) => (
                    <rect key={a} x={-1.1} y={-g.r * 0.62} width={2.2} height={g.r * 0.62} transform={`rotate(${a})`} className={s.spoke} />
                  ))}
                  <circle r={2.4} className={s.hub} />
                </g>
              </g>
            </g>
          );
        })}
        {r.links
          .filter((l) => l.kind !== "mesh")
          .map((l, i) => (
            <g key={`b${i}`} className={s.belt}>
              {beltLines(r.gears[l.a]!, r.gears[l.b]!, l.kind === "cross").map(([x1, y1, x2, y2], j) => (
                <line key={j} x1={x1} y1={y1} x2={x2} y2={y2} />
              ))}
            </g>
          ))}
        {r.gears.map((g, i) =>
          g.pulley ? (
            <g key={`p${i}`} transform={`translate(${g.x} ${g.y})`}>
              <circle r={PULLEY + 0.9} className={s.pulley} />
              <circle r={PULLEY - 2.2} className={s.pulleyIn} />
            </g>
          ) : null,
        )}
      </g>
      <MotorArrow g={r.gears[r.driver]!} dir={r.driverDir} />
      <text x={r.gears[r.driver]!.x} y={r.gears[r.driver]!.y + 1.6} className={s.tag}>
        M
      </text>
      <circle cx={r.gears[r.target]!.x} cy={r.gears[r.target]!.y} r={r.gears[r.target]!.r + TIP + 2.5} className={s.ring} />
    </svg>
  );
}

export function GearsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [bursts, burst] = useBursts();
  const quiz = useQuizRounds<Answer>({ count: ROUNDS, roundMs: (i) => rounds[i]!.ms, onTimeout: () => pick(null), onFinish });
  const { index, phase, answer: a } = quiz;
  const r = rounds[index]!;

  const pick = useCallback(
    (i: number | null) => {
      if (phase !== "ask") return;
      const res = scoreAnswer(r, i, quiz.elapsed(), quiz.streak());
      quiz.record(res);
      const [bx, by, bw, bh] = fitBox(r);
      if (res.correct) burst({ x: ((r.gears[r.target]!.x - bx) / bw) * 100, y: ((r.gears[r.target]!.y - by) / bh) * 100, tone: res.multiplier > 1.2 ? "great" : "good", sparks: 12 });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, r, quiz.record],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(n - 1);
      if (phase === "reveal" && e.key === "Enter") quiz.next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, quiz]);

  const tone = a ? (a.correct ? "right" : "wrong") : "idle";
  const askText = r.kind === "speed" ? "Which way does the gold gear turn, and is it faster or slower than the motor?" : "The motor turns. What does the gold gear do?";

  return (
    <div className={q.game} data-testid="gears" data-phase={phase} data-correct={r.correct} data-round={index}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Train"
        prompt={
          phase === "ask" ? (
            r.kind === "speed" ? "Which way, how fast?" : "Which way does it turn?"
          ) : a?.correct ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <span className={q.bad}>
              <MissSound />
              {a?.picked == null ? "Time's up" : "Not quite"}
            </span>
          )
        }
        score={quiz.score}
        timer={phase === "ask" ? { key: `t${index}`, ms: r.ms } : null}
      />
      <div className={q.play}>
        <div className={`${k.stage} ${q.stage}`} data-tone={tone}>
          <Train key={index} r={r} reveal={phase === "reveal"} />
          <Bursts bursts={bursts} />
        </div>
        <div className={q.side}>
          <p className={q.ask}>{askText}</p>
          <div className={q.options} key={`o${index}`}>
            {r.options.map((o, i) => {
              const state = phase === "ask" ? undefined : i === r.correct ? "answer" : i === a?.picked ? "picked" : "dim";
              return (
                <button key={o} type="button" className={k.option} data-state={state} data-testid="gears-option" onClick={() => pick(i)} disabled={phase !== "ask"}>
                  <span className={q.icon} aria-hidden>
                    {LABEL[o][0]}
                  </span>
                  {LABEL[o][1]}
                  <span className={k.keycap} style={{ marginLeft: "auto" }}>
                    {i + 1}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className={q.footer}>
        <span className={q.hint}>{phase === "ask" ? "Meshing gears turn opposite ways. Belts carry the turn across." : explain(r)}</span>
        {phase === "reveal" && (
          <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
            {index + 1 < ROUNDS ? "Next train" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
