"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import q from "@/games/kit/spatial-quiz.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, beltLines, createRounds, gearPath, type Option, PULLEY, type Round, ROUNDS, scoreAnswer, TIP } from "./logic";
import s from "./Gears.module.css";

const LABEL: Record<Option, string> = {
  cw: "Clockwise",
  ccw: "Anticlockwise",
  jam: "Jammed",
  still: "Stays still",
  "cw-fast": "Clockwise, faster",
  "cw-slow": "Clockwise, slower",
  "ccw-fast": "Anticlockwise, faster",
  "ccw-slow": "Anticlockwise, slower",
};

/** The picture of an answer, drawn round (0, 0) and about 20 wide: a turning arrow with its speed in the middle, a cross or a pause. */
function Sign({ o }: { o: Option }) {
  if (o === "jam") return <path d="M-6 -6L6 6M6 -6L-6 6" />;
  if (o === "still") return <path d="M-4 -7V7M4 -7V7" />;
  return (
    <>
      <g transform={o.startsWith("ccw") ? "scale(-1 1)" : undefined}>
        <path d="M7.73 2.07A8 8 0 1 1 3.38 -7.25" />
        <polygon points="8.9,-4.7 5.1,-11 1.6,-3.5" />
      </g>
      {o.endsWith("fast") && <path d="M-3.4 -2.6L-0.8 0L-3.4 2.6M0.9 -2.6L3.5 0L0.9 2.6" strokeWidth="2" />}
      {o.endsWith("slow") && <circle r="1.5" strokeWidth="2" />}
    </>
  );
}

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

/** Curved arrow around a gear, the way it turns. */
function TurnArrow({ g, dir, className }: { g: Round["gears"][number]; dir: 1 | -1; className?: string }) {
  const R = g.r + TIP + 5;
  const [a0, a1] = dir > 0 ? [-148, -46] : [-32, -134];
  const at = (a: number, r = R): [number, number] => [Math.cos((a * Math.PI) / 180) * r, Math.sin((a * Math.PI) / 180) * r];
  const [sx, sy] = at(a0);
  const [ex, ey] = at(a1);
  const [tx, ty] = at(a1 + dir * 20);
  const [ox, oy] = at(a1, R + 4.6);
  const [ix, iy] = at(a1, R - 4.6);
  return (
    <g transform={`translate(${g.x} ${g.y})`} className={className} aria-hidden>
      <g className={s.nudge} style={{ "--dir": dir } as CSSProperties}>
        <path d={`M${sx} ${sy}A${R} ${R} 0 0 ${dir > 0 ? 1 : 0} ${ex} ${ey}`} />
        <polygon points={`${tx},${ty} ${ox},${oy} ${ix},${iy}`} />
      </g>
    </g>
  );
}

/** A viewBox hugging the train (never tighter than 110 wide), so small trains still fill the board. */
function fitBox(r: Round): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  r.gears.forEach((g, i) => {
    // The motor and the gold gear have an arrow round them.
    const m = g.r + TIP + (i === r.driver || i === r.target ? 11 : 4);
    x0 = Math.min(x0, g.x - m); y0 = Math.min(y0, g.y - m); x1 = Math.max(x1, g.x + m); y1 = Math.max(y1, g.y + m);
  });
  const w = Math.max(110, x1 - x0);
  const h = Math.max(70, y1 - y0);
  return [(x0 + x1 - w) / 2, (y0 + y1 - h) / 2, w, h];
}

/** The gears between the motor and the gold one. */
const IDLERS: HueId[] = ["ice", "teal", "blue"];

/** Light along the upper left of a round thing: a strip that thins out towards both ends. */
function crescent(R: number, width: number): string {
  const at = (deg: number) => [R * Math.sin((deg * Math.PI) / 180), -R * Math.cos((deg * Math.PI) / 180)].map((v) => v.toFixed(2)).join(" ");
  const [a, b] = [at(-128), at(38)];
  return `M${a}A${R.toFixed(2)} ${R.toFixed(2)} 0 0 1 ${b}A${(R + width).toFixed(2)} ${(R + width).toFixed(2)} 0 0 0 ${a}Z`;
}

/** One gear, lying flat with light on it from the upper left. The light stays put while the gear turns under it. */
function Cog({ g, d, phase, hue, spin, dur, delay, children }: { g: Round["gears"][number]; d: string; phase: number; hue: HueId; spin: 0 | 1 | -1; dur: number; delay: number; children?: ReactNode }) {
  const turning = spin ? s.spin : undefined;
  const style = spin ? ({ "--dur": `${dur.toFixed(2)}s`, animationDirection: spin > 0 ? "normal" : "reverse" } as CSSProperties) : undefined;
  const holes = g.r > 17 ? 6 : g.r > 12 ? 5 : 4;
  return (
    <g transform={`translate(${g.x} ${g.y})`} style={paint(hue)}>
      <g className={s.gear} style={{ animationDelay: `${delay}ms` }}>
        <g transform="translate(0 3)">
          <g className={turning} style={style}>
            <path d={d} transform={`rotate(${phase.toFixed(1)})`} className={s.under} />
          </g>
        </g>
        <g className={turning} style={style}>
          <g transform={`rotate(${phase.toFixed(1)})`}>
            <path d={d} className={s.body} />
            <circle r={g.r * 0.8} className={s.dish} />
            {Array.from({ length: holes }, (_, i) => (
              <circle key={i} cy={-g.r * 0.54} r={g.r * 0.145} transform={`rotate(${(i * 360) / holes})`} className={s.hole} />
            ))}
          </g>
        </g>
        <path d={crescent(g.r * 0.74, g.r * 0.5)} className={s.light} />
        {children ?? (
          <>
            <circle r="3.6" className={s.hub} />
            <circle r="1.4" className={s.bolt} />
          </>
        )}
      </g>
    </g>
  );
}

function Train({ r, reveal, right }: { r: Round; reveal: boolean; right: boolean }) {
  const paths = useMemo(() => r.gears.map((g) => gearPath(g.teeth)), [r]);
  const box = useMemo(() => fitBox(r), [r]);
  const between = r.gears.map((_, i) => i).filter((i) => i !== r.driver && i !== r.target);
  const goal = r.gears[r.target]!;
  const result = r.options[r.correct]!;
  const turns = r.dirs[r.target]!;
  return (
    <svg viewBox={box.map((v) => v.toFixed(1)).join(" ")} className={s.svg} data-jam={(reveal && r.jammed) || undefined} role="img" aria-label="A train of gears">
      <g className={s.train}>
        {r.gears.map((g, i) => (
          <Cog
            key={i}
            g={g}
            d={paths[i]!}
            phase={r.phases[i]!}
            hue={i === r.driver ? "pink" : i === r.target ? "gold" : IDLERS[between.indexOf(i) % IDLERS.length]!}
            spin={reveal ? (Math.sign(r.dirs[i]!) as 0 | 1 | -1) : 0}
            dur={5 / (r.speeds[i] || 1)}
            delay={i * 60}
          >
            {g.pulley ? <circle r={PULLEY + 0.6} className={s.pulley} /> : undefined}
          </Cog>
        ))}
        {r.links
          .filter((l) => l.kind !== "mesh")
          .map((l, i) => (
            <g key={`b${i}`} className={s.belt} data-run={(reveal && !r.jammed && r.dirs[l.a] !== 0) || undefined}>
              {beltLines(r.gears[l.a]!, r.gears[l.b]!, l.kind === "cross").map(([x1, y1, x2, y2], j) => (
                <g key={j}>
                  <line x1={x1} y1={y1} x2={x2} y2={y2} />
                  <line x1={x1} y1={y1} x2={x2} y2={y2} className={s.weave} />
                </g>
              ))}
            </g>
          ))}
        {/* What stops it: every pair of teeth that push against each other. */}
        {reveal &&
          r.jammed &&
          r.links
            .filter((l) => l.kind === "mesh")
            .map((l, i) => {
              const [ga, gb] = [r.gears[l.a]!, r.gears[l.b]!];
              const f = ga.r / (ga.r + gb.r);
              return <path key={i} d="M0 -5L1.4 -1.4L5 0L1.4 1.4L0 5L-1.4 1.4L-5 0L-1.4 -1.4Z" transform={`translate(${ga.x + (gb.x - ga.x) * f} ${ga.y + (gb.y - ga.y) * f})`} className={s.clash} />;
            })}
      </g>
      <TurnArrow g={r.gears[r.driver]!} dir={r.driverDir} className={s.arrow} />
      <g transform={`translate(${r.gears[r.driver]!.x} ${r.gears[r.driver]!.y})`} className={s.motor}>
        <circle r="5.8" />
        <path d="M1 -4.2L-2.6 0.7H-0.2L-1 4.2L2.6 -0.7H0.2Z" />
      </g>
      <circle cx={goal.x} cy={goal.y} r={goal.r + TIP + 3} className={s.ring} data-target data-off={reveal || undefined} />
      {reveal && turns !== 0 && !r.jammed && <TurnArrow g={goal} dir={turns > 0 ? 1 : -1} className={`${s.arrow} ${s.found}`} />}
      <g transform={`translate(${goal.x} ${goal.y})`} className={s.ask} data-tone={reveal ? (right ? "right" : "wrong") : undefined}>
        <g key={reveal ? "r" : "q"} className={s.badge}>
          <circle r="7.2" />
          {reveal ? (
            <g transform="scale(0.44)" className={s.sign}>
              <Sign o={result} />
            </g>
          ) : (
            <text>?</text>
          )}
        </g>
      </g>
    </svg>
  );
}

export function GearsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [bursts, burst] = useBursts();
  const stage = useRef<HTMLDivElement>(null);
  const quiz = useQuizRounds<Answer>({ count: ROUNDS, roundMs: (i) => rounds[i]!.ms, onTimeout: () => pick(null), onFinish });
  const { index, phase, answer: a } = quiz;
  const r = rounds[index]!;

  const pick = useCallback(
    (i: number | null) => {
      if (phase !== "ask") return;
      const res = scoreAnswer(r, i, quiz.elapsed(), quiz.streak());
      quiz.record(res);
      const box = stage.current?.getBoundingClientRect();
      const goal = stage.current?.querySelector("[data-target]")?.getBoundingClientRect();
      if (res.correct && box && goal) burst({ x: ((goal.x + goal.width / 2 - box.x) / box.width) * 100, y: ((goal.y + goal.height / 2 - box.y) / box.height) * 100, tone: res.multiplier > 1.2 ? "great" : "good", sparks: 16, spread: 110 });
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
            <Miss>{a?.picked == null ? "Time's up" : "Not quite"}</Miss>
          )
        }
        score={quiz.score}
        timer={phase === "ask" ? { key: `t${index}`, ms: r.ms } : null}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-tone={tone} ref={stage}>
          <Train key={index} r={r} reveal={phase === "reveal"} right={!!a?.correct} />
          <Bursts bursts={bursts} />
        </div>
        <div>
          <p className={`${q.ask} ${s.askText}`}>{phase === "ask" ? askText : explain(r)}</p>
          <div className={`${q.options} ${s.options}`} key={`o${index}`}>
            {r.options.map((o, i) => {
              const state = phase === "ask" ? undefined : i === r.correct ? "answer" : i === a?.picked ? "picked" : "dim";
              return (
                <button key={o} type="button" className={`${k.option} ${s.opt}`} data-state={state} data-testid="gears-option" onClick={() => pick(i)} disabled={phase !== "ask"}>
                  <svg viewBox="-12 -12 24 24" className={`${s.icon} ${s.sign}`} aria-hidden>
                    <Sign o={o} />
                  </svg>
                  {LABEL[o]}
                  <span className={k.keycap} style={{ marginLeft: "auto" }}>
                    {i + 1}
                  </span>
                </button>
              );
            })}
          </div>
          <div className={s.foot}>
            {phase === "ask" ? (
              <p className={k.hint}>Meshing gears turn opposite ways. Belts carry the turn across.</p>
            ) : (
              <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
                {index + 1 < ROUNDS ? "Next train" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
