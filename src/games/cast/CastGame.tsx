"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { A, Cube, CubePaint, cubesOf as inOrder, P } from "@/games/blocks/Cubes";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { type Pt, pts } from "@/games/kit/spatial-iso";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, cubesOf, frontOf, type Round, ROUNDS, same, scoreRound, sideOf } from "./logic";
import s from "./Cast.module.css";

/** Between the floor and the walls, so a shadow never touches its cube. */
const GAP = 0.35;

/** One square of a shadow: still to come, there and right (`hit`, or `done` when its whole line is), or too much. */
const mark = (z: number, want: number, have: number) => (z < want ? (z < have ? (want === have ? "done" : "hit") : "need") : z < have ? "over" : undefined);

/** The corner of a room: the stack on the floor, two lamps in front of it, and the shadows it throws on the two walls. */
function Scene({ r, h, onAdd }: { r: Round; h: number[][]; onAdd?: (x: number, y: number) => void }) {
  const n = r.n;
  const H = r.maxH;
  const front = frontOf(h);
  const side = sideOf(h);
  const steps = Array.from({ length: n }, (_, i) => i);
  const up = Array.from({ length: H }, (_, z) => z);
  // Both walls as "along, up" so they are drawn by the same code: the north wall runs along x, the west one along y.
  const walls = [
    { at: (u: number, z: number): Pt => P(u, -GAP, z), want: r.front, have: front, cls: s.wallN },
    { at: (u: number, z: number): Pt => P(-GAP, u, z), want: r.side, have: side, cls: s.wallW },
  ];
  const lamps = [
    { at: P(n / 2, n + 1.25, 0), c1: P(0, n, 0), c2: P(n, n, 0) },
    { at: P(n + 1.25, n / 2, 0), c1: P(n, 0, 0), c2: P(n, n, 0) },
  ];
  const [x0, y0] = [-(n + 0.5) * A - 8, -(H + 0.55) * A - 10];
  const [w, tall] = [2 * -x0, (n + 0.62) * A + 20 - y0];
  return (
    <svg viewBox={`${x0} ${y0} ${w} ${tall}`} className={s.scene} role="img" aria-label={`A stack of ${cubesOf(h)} cubes`}>
      <CubePaint id="cst" className={s.lilac} />
      <defs>
        <radialGradient id="cst-glow">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.3" className={s.glowA} />
          <stop offset="1" className={s.glowB} />
        </radialGradient>
        {lamps.map((l, i) => (
          <linearGradient key={i} id={`cst-b${i}`} gradientUnits="userSpaceOnUse" x1={l.at[0]} y1={l.at[1]} x2={(l.c1[0] + l.c2[0]) / 2} y2={(l.c1[1] + l.c2[1]) / 2}>
            <stop offset="0" className={s.beamA} />
            <stop offset="1" className={s.beamB} />
          </linearGradient>
        ))}
      </defs>
      {walls.map(({ at, want, have, cls }, i) => (
        <g key={i} className={`${s.wall} ${cls}`} data-done={same(want, have) || undefined}>
          <polygon points={pts(at(-0.12, -0.35), at(n + 0.12, -0.35), at(n + 0.12, H + 0.18), at(-0.12, H + 0.18))} className={s.slab} />
          <polyline points={pts(at(n + 0.12, -0.35), at(n + 0.12, H + 0.18), at(-0.12, H + 0.18))} className={s.slabTop} />
          {steps.map((u) =>
            up.map((z) => (
              <polygon key={`${u}-${z}`} className={s.square} data-s={mark(z, want[u]!, have[u]!)} points={pts(at(u + 0.06, z + 0.06), at(u + 0.94, z + 0.06), at(u + 0.94, z + 0.94), at(u + 0.06, z + 0.94))} />
            )),
          )}
        </g>
      ))}
      <polygon points={pts(P(-GAP, n + 0.12, -0.2), P(n + 0.12, n + 0.12, -0.2), P(n + 0.12, -GAP, -0.2), P(n + 0.12, -GAP, 0), P(-GAP, -GAP, 0), P(-GAP, n + 0.12, 0))} className={s.floorEdge} />
      <polygon points={pts(P(-GAP, -GAP, 0), P(n + 0.12, -GAP, 0), P(n + 0.12, n + 0.12, 0), P(-GAP, n + 0.12, 0))} className={s.floor} />
      {steps.map((y) =>
        steps.map((x) => (
          <polygon key={`${x}-${y}`} className={s.spot} data-on={onAdd ? true : undefined} onClick={() => onAdd?.(x, y)} points={pts(P(x + 0.05, y + 0.05, 0), P(x + 0.95, y + 0.05, 0), P(x + 0.95, y + 0.95, 0), P(x + 0.05, y + 0.95, 0))} />
        )),
      )}
      {lamps.map((l, i) => (
        <g key={i}>
          <polygon points={pts(l.at, l.c1, l.c2)} fill={`url(#cst-b${i})`} />
          <g transform={`translate(${l.at[0].toFixed(1)} ${l.at[1].toFixed(1)})`} className={s.lamp}>
            <circle r="15" fill="url(#cst-glow)" className={s.halo} style={{ animationDelay: `${i * -900}ms` }} />
            <circle r="5.4" />
          </g>
        </g>
      ))}
      <g className={s.lilac}>
        {inOrder(h).map(([x, y, z]) => (
          <g key={`${x}-${y}-${z}`} data-on={onAdd ? true : undefined} className={s.cube} onClick={() => onAdd?.(x, y)}>
            <Cube x={x} y={y} z={z} id="cst" className={s.drop} />
          </g>
        ))}
      </g>
    </svg>
  );
}

/** A shadow laid beside the building plan, one line of squares for each row or column of it. */
function Strip({ want, have, max, label, className }: { want: number[]; have: number[]; max: number; label: string; className?: string }) {
  return (
    <div className={className} aria-label={`${label}: ${want.join(", ")}`}>
      {want.map((v, i) => (
        <div key={i}>
          {Array.from({ length: max }, (_, z) => (
            <span key={z} className={s.sq} data-s={mark(z, v, have[i]!)} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function CastGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [bursts, burst] = useBursts();
  const quiz = useQuizRounds<Answer>({ count: ROUNDS, roundMs: (i) => rounds[i]!.ms, onTimeout: () => submitRef.current(true), onFinish });
  const { index, phase, answer: a } = quiz;
  const r = rounds[index]!;
  const blank = (n: number) => Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
  const [shown, setShown] = useState(index);
  const [h, setH] = useState<number[][]>(() => blank(r.n));
  if (shown !== index) {
    setShown(index);
    setH(blank(r.n));
  }
  const front = frontOf(h);
  const side = sideOf(h);
  const matched = same(front, r.front) && same(side, r.side);
  const cubes = cubesOf(h);

  const submit = useCallback(
    (timedOut: boolean) => {
      if (phase !== "ask") return;
      const res = scoreRound(r, h, quiz.elapsed(), quiz.streak());
      quiz.record(res);
      if (timedOut && !res.matched) sfx.timeUp();
      if (res.matched) burst({ x: 50, y: 45, tone: res.correct ? "great" : "good", sparks: res.correct ? 16 : 8, spread: 80 });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [phase, r, h, quiz.record],
  );
  const submitRef = useRef(submit);
  submitRef.current = submit;

  const bump = (x: number, y: number, d: 1 | -1) => {
    if (phase !== "ask") return;
    const cur = h[y]![x]!;
    const nv = d > 0 ? (cur >= r.maxH ? 0 : cur + 1) : Math.max(0, cur - 1);
    if (nv === cur) return;
    if (nv > cur) sfx.place();
    else sfx.back();
    setH(h.map((row, yy) => (yy === y ? row.map((v, xx) => (xx === x ? nv : v)) : row)));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter") return;
      if (phase === "reveal") quiz.next();
      else if (matched) submit(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, matched, submit, quiz]);

  const status = matched ? (cubes === r.par ? "Both shadows match, at par." : `Both match. ${cubes} cubes: can you use fewer?`) : "Tap a square to build on it.";
  const short = phase === "reveal" && !!a && !a.correct;

  return (
    <div className={s.game} data-testid="cast" data-phase={phase} data-round={index} data-n={r.n} data-max={r.maxH} data-example={JSON.stringify(r.example)} data-matched={matched || undefined}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Stack"
        prompt={
          phase === "ask" ? (
            "Cast both shadows"
          ) : a?.matched ? (
            <PointsLine points={a.points} parts={["100 match", `${a.thrift} thrift`, `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>Time&apos;s up</Miss>
          )
        }
        score={quiz.score}
        timer={phase === "ask" ? { key: `t${index}`, ms: r.ms } : null}
      />

      <div className={`${k.duo} ${s.duo}`}>
        <div className={`${k.stage} ${s.stage}`} data-tone={a ? (a.correct ? "right" : a.matched ? "ok" : "wrong") : "idle"}>
          <Scene key={index} r={r} h={short ? r.example : h} onAdd={phase === "ask" ? (x, y) => bump(x, y, 1) : undefined} />
          <span className={s.count} data-tone={matched ? (cubes === r.par ? "good" : "near") : undefined}>
            {short ? (
              <>A stack at par</>
            ) : (
              <>
                <b>{cubes}</b> {cubes === 1 ? "cube" : "cubes"}
              </>
            )}
          </span>
          <span className={s.count} data-par>
            par <b>{r.par}</b>
          </span>
          <Bursts bursts={bursts} />
        </div>

        <div>
          <div className={s.plan} style={{ "--n": r.n, "--h": r.maxH } as CSSProperties} key={`p${index}`}>
            <Strip want={r.front} have={front} max={r.maxH} label="Front shadow" className={s.frontStrip} />
            <Strip want={r.side} have={side} max={r.maxH} label="Side shadow" className={s.sideStrip} />
            <div className={s.grid} data-testid="cast-grid">
              {h.map((row, y) =>
                row.map((v, x) => (
                  <button
                    key={`${x},${y}`}
                    type="button"
                    className={`${v > 0 ? k.tile : k.slot} ${s.cell}`}
                    style={{ "--v": v } as CSSProperties}
                    data-testid="cast-cell"
                    data-x={x}
                    data-y={y}
                    data-h={v}
                    disabled={phase !== "ask"}
                    onClick={() => bump(x, y, 1)}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      bump(x, y, -1);
                    }}
                    aria-label={`Tower at column ${x + 1}, row ${y + 1}: ${v} high`}
                  >
                    {v > 0 && <span key={v}>{v}</span>}
                    {short && r.example[y]![x]! > 0 && <span className={s.hintNum}>{r.example[y]![x]}</span>}
                  </button>
                )),
              )}
            </div>
          </div>
          <div className={s.foot} data-ready={phase === "reveal" || matched || undefined}>
            <p className={`${k.hint} ${s.status}`}>
              {phase === "ask" ? (
                status
              ) : a?.matched ? (
                a.correct ? (
                  "At par. A tower can serve both shadows at once."
                ) : (
                  `${a.cubes} cubes against par ${r.par}. Green numbers: a stack at par.`
                )
              ) : (
                "The shadows didn't match. Green numbers: a stack at par."
              )}
            </p>
            {phase === "ask" ? (
              <button type="button" className={k.next} onClick={() => submit(false)} disabled={!matched} data-testid="cast-done">
                Done
              </button>
            ) : (
              <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
                {index + 1 < ROUNDS ? "Next stack" : "See results"} →
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
