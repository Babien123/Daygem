"use client";

import { type CSSProperties, useCallback, useEffect, useMemo } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import q from "@/games/kit/spatial-quiz.module.css";
import type { GameViewProps } from "@/platform/types";
import { type Answer, basis, createRounds, dot, flatten, hullOf, pieces, project, type Round, ROUNDS, scoreAnswer, shapeName, toCamera, type V3 } from "./logic";
import s from "./Slice.module.css";

const S = 60;
const LIGHT: V3 = [-0.35, -0.55, 0.76];

type P2 = [number, number];
const pts = (ps: P2[]) => ps.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");

interface Drawn {
  key: string;
  points: P2[];
  shade: number;
  cut: boolean;
  depth: number;
}

/** Visible faces of a convex solid, shaded, plus its hidden edges. */
function drawSolid(verts: V3[], r: Round, cutNormal: V3 | null) {
  const { points, faces, normals } = hullOf(verts);
  const cam = toCamera(r.view);
  const P = (p: V3): P2 => {
    const [x, y] = project(p, r.view);
    return [x * S, y * S];
  };
  const front: Drawn[] = [];
  const hidden: [P2, P2][] = [];
  faces.forEach((f, i) => {
    const n = normals[i]!;
    const vis = dot(n, cam) > 1e-4;
    const ps = f.map((j) => P(points[j]!));
    if (vis) {
      const isCut = !!cutNormal && Math.abs(Math.abs(dot(n, cutNormal)) - 1) < 1e-4;
      const depth = f.reduce((a, j) => a + project(points[j]!, r.view)[2], 0) / f.length;
      front.push({ key: `f${i}`, points: ps, shade: Math.max(0, dot(n, LIGHT)), cut: isCut, depth });
    } else ps.forEach((p, j) => hidden.push([p, ps[(j + 1) % ps.length]!]));
  });
  return { front, hidden };
}

function Scene({ r, reveal }: { r: Round; reveal: boolean }) {
  const data = useMemo(() => {
    const P = (p: V3): P2 => {
      const [x, y] = project(p, r.view);
      return [x * S, y * S];
    };
    const whole = drawSolid(r.verts, r, null);
    const [far, near] = pieces(r.verts, r.n, r.d, r.cut);
    const halves = [far, near].map((v) => drawSolid(v, r, r.n));
    // Which half is nearer the camera: draw the far one first.
    const cam = toCamera(r.view);
    const farFirst = dot(r.n, cam) < 0;
    // How the halves part on screen: along the cut's normal.
    const o = P([0, 0, 0]);
    const t = P(r.n);
    const dx = t[0] - o[0];
    const dy = t[1] - o[1];
    const L = Math.hypot(dx, dy) || 1;
    const part: P2 = [(dx / L) * 26, (dy / L) * 26];
    // Cut outline, each edge marked by whether it runs over a face we can see.
    const { points, faces, normals } = hullOf(r.verts);
    const cutEdges = r.cut.map((a, i) => {
      const b = r.cut[(i + 1) % r.cut.length]!;
      const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
      const fi = faces.findIndex((f, j) => Math.abs(dot(normals[j]!, m) - dot(normals[j]!, points[f[0]!]!)) < 1e-4);
      const vis = fi >= 0 && dot(normals[fi]!, cam) > 1e-4;
      return { a: P(a), b: P(b), vis };
    });
    // The glass sheet: a square in the cut's plane, centred on the cut.
    const [u, v] = basis(r.n);
    const c: V3 = r.cut.reduce<V3>((acc, p) => [acc[0] + p[0] / r.cut.length, acc[1] + p[1] / r.cut.length, acc[2] + p[2] / r.cut.length], [0, 0, 0]);
    const R = 1.75;
    const sheet = [
      [1, 1],
      [1, -1],
      [-1, -1],
      [-1, 1],
    ].map(([a, b]) => P([c[0] + (u[0] * a! + v[0] * b!) * R, c[1] + (u[1] * a! + v[1] * b!) * R, c[2] + (u[2] * a! + v[2] * b!) * R]));
    const all = [...sheet, ...r.verts.map(P)];
    const xs = all.map((p) => p[0]);
    const ys = all.map((p) => p[1]);
    const pad = 22;
    const box = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
    return { whole, halves, farFirst, part, cutEdges, sheet, box };
  }, [r]);
  const { whole, halves, farFirst, part, cutEdges, sheet, box } = data;
  const order = farFirst ? [0, 1] : [1, 0];
  const fill = (d: Drawn) => (d.cut ? "#8f80f5" : `rgb(${Math.round(70 + d.shade * 140)}, ${Math.round(72 + d.shade * 136)}, ${Math.round(86 + d.shade * 140)})`);
  return (
    <svg viewBox={box.map((x) => x.toFixed(1)).join(" ")} className={s.svg} data-reveal={reveal || undefined} role="img" aria-label={`A ${r.label} cut by a flat sheet`}>
      {!reveal ? (
        <g className={s.solid}>
          {whole.front.map((f) => (
            <polygon key={f.key} points={pts(f.points)} fill={fill(f)} className={s.face} />
          ))}
          <polygon points={pts(sheet)} className={s.sheet} />
          {whole.hidden.map(([a, b], i) => (
            <line key={`h${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={s.hidden} />
          ))}
          {cutEdges.map((e, i) => (
            <line key={`c${i}`} x1={e.a[0]} y1={e.a[1]} x2={e.b[0]} y2={e.b[1]} className={s.cut} data-vis={e.vis || undefined} />
          ))}
        </g>
      ) : (
        <g>
          {order.map((h) => (
            <g key={h} className={s.half} style={{ "--px": `${(h === 0 ? part[0] : -part[0]).toFixed(1)}px`, "--py": `${(h === 0 ? part[1] : -part[1]).toFixed(1)}px` } as CSSProperties}>
              {halves[h]!.front
                .slice()
                .sort((a, b) => b.depth - a.depth)
                .map((f) => (
                  <polygon key={f.key} points={pts(f.points)} fill={fill(f)} className={f.cut ? s.cutFace : s.face} />
                ))}
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function Shape({ poly }: { poly: readonly (readonly [number, number])[] }) {
  return (
    <svg viewBox="-1.18 -1.18 2.36 2.36" className={s.shape} aria-hidden>
      <polygon points={poly.map(([x, y]) => `${x},${y}`).join(" ")} />
    </svg>
  );
}

export function SliceGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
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
      if (res.correct) burst({ x: 50, y: 45, tone: res.multiplier > 1.2 ? "great" : "good", sparks: 12 });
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

  const truthName = useMemo(() => shapeName(flatten(r.cut, r.n)), [r]);
  const tone = a ? (a.correct ? "right" : "wrong") : "idle";

  return (
    <div className={q.game} data-testid="slice" data-phase={phase} data-correct={r.correct} data-round={index}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Solid"
        prompt={
          phase === "ask" ? (
            "What shape is the cut?"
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
          <Scene key={index} r={r} reveal={phase === "reveal"} />
          <span className={s.solidName}>{r.label}</span>
          <Bursts bursts={bursts} />
        </div>
        <div className={q.side}>
          <p className={q.ask}>Seen face on, the cut is…</p>
          <div className={`${q.options} ${s.options}`} key={`o${index}`}>
            {r.options.map((o, i) => {
              const state = phase === "ask" ? undefined : i === r.correct ? "answer" : i === a?.picked ? "picked" : "dim";
              return (
                <button key={i} type="button" className={`${k.option} ${s.option}`} data-state={state} data-testid="slice-option" onClick={() => pick(i)} disabled={phase !== "ask"} aria-label={`Shape ${i + 1}`}>
                  <Shape poly={o} />
                  <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      <div className={q.footer}>
        <span className={q.hint}>{phase === "ask" ? "Imagine turning the cut face square to you." : <>The cut is <b>{truthName}</b>.</>}</span>
        {phase === "reveal" && (
          <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
            {index + 1 < ROUNDS ? "Next solid" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
