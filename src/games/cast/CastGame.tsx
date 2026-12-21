"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { iso, pts } from "@/games/kit/spatial-iso";
import { useQuizRounds } from "@/games/kit/spatial-quiz";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, cubesOf, frontOf, type Round, ROUNDS, same, scoreRound, sideOf } from "./logic";
import s from "./Cast.module.css";

const A = 20;
const GAP = 0.35;

/** The stack in isometric view, with the two walls and the shadows it throws on them. */
function Scene({ r, h }: { r: Round; h: number[][] }) {
  const n = r.n;
  const H = r.maxH;
  const front = frontOf(h);
  const side = sideOf(h);
  const P = (x: number, y: number, z: number) => iso(x, y, z, A);
  const corners = [P(-GAP, -GAP, H + 0.4), P(n, -GAP, H + 0.4), P(-GAP, n, H + 0.4), P(n, n, 0), P(n, -GAP, 0), P(-GAP, n, 0)];
  const x0 = Math.min(...corners.map((c) => c[0])) - 8;
  const x1 = Math.max(...corners.map((c) => c[0])) + 8;
  const y0 = Math.min(...corners.map((c) => c[1])) - 8;
  const y1 = Math.max(...corners.map((c) => c[1])) + 8;
  const cubes: [number, number, number][] = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let z = 0; z < h[y]![x]!; z++) cubes.push([x, y, z]);
  cubes.sort((a, b) => a[0] + a[1] - (b[0] + b[1]) || a[2] - b[2]);
  return (
    <svg viewBox={`${x0} ${y0} ${x1 - x0} ${y1 - y0}`} className={s.scene} role="img" aria-label={`A stack of ${cubesOf(h)} cubes`}>
      {/* North wall (front shadow) and west wall (side shadow). */}
      <polygon className={s.wall} points={pts(P(0, -GAP, 0), P(n, -GAP, 0), P(n, -GAP, H), P(0, -GAP, H))} />
      <polygon className={s.wall} data-side points={pts(P(-GAP, 0, 0), P(-GAP, n, 0), P(-GAP, n, H), P(-GAP, 0, H))} />
      {r.front.map((v, x) => (
        <polygon key={`tf${x}`} className={s.wallTarget} points={pts(P(x, -GAP, 0), P(x + 1, -GAP, 0), P(x + 1, -GAP, v), P(x, -GAP, v))} />
      ))}
      {r.side.map((v, y) => (
        <polygon key={`ts${y}`} className={s.wallTarget} points={pts(P(-GAP, y, 0), P(-GAP, y + 1, 0), P(-GAP, y + 1, v), P(-GAP, y, v))} />
      ))}
      {front.map((v, x) =>
        v ? <polygon key={`f${x}`} className={s.shadow} data-off={v !== r.front[x] || undefined} points={pts(P(x, -GAP, 0), P(x + 1, -GAP, 0), P(x + 1, -GAP, v), P(x, -GAP, v))} /> : null,
      )}
      {side.map((v, y) =>
        v ? <polygon key={`s${y}`} className={s.shadow} data-off={v !== r.side[y] || undefined} points={pts(P(-GAP, y, 0), P(-GAP, y + 1, 0), P(-GAP, y + 1, v), P(-GAP, y, v))} /> : null,
      )}
      {/* Floor. */}
      {Array.from({ length: n * n }, (_, i) => {
        const x = i % n;
        const y = Math.floor(i / n);
        return <polygon key={`fl${i}`} className={s.floor} points={pts(P(x, y, 0), P(x + 1, y, 0), P(x + 1, y + 1, 0), P(x, y + 1, 0))} />;
      })}
      {cubes.map(([x, y, z]) => (
        <g key={`${x},${y},${z}`} className={s.cube}>
          <polygon className={s.top} points={pts(P(x, y, z + 1), P(x + 1, y, z + 1), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1))} />
          <polygon className={s.left} points={pts(P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x, y + 1, z + 1))} />
          <polygon className={s.right} points={pts(P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, z + 1), P(x + 1, y, z + 1))} />
        </g>
      ))}
      {/* Lamps: one shining from the front, one from the right. */}
      <g className={s.lamp}>
        <circle cx={P(n / 2, n + 1.1, 0.3)[0]} cy={P(n / 2, n + 1.1, 0.3)[1]} r={4} />
        <circle cx={P(n + 1.1, n / 2, 0.3)[0]} cy={P(n + 1.1, n / 2, 0.3)[1]} r={4} />
      </g>
    </svg>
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

  const status = matched ? (cubes === r.par ? "Both shadows match, at par." : `Both shadows match. ${cubes} cubes: can you use fewer?`) : "Build until both shadows match.";

  return (
    <div className={s.game} data-testid="cast" data-phase={phase} data-round={index} data-n={r.n} data-max={r.maxH} data-example={JSON.stringify(r.example)} data-matched={matched || undefined}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Stack"
        prompt={
          phase === "ask" ? (
            <>
              Cast both shadows · <span className={s.par}>par {r.par}</span>
            </>
          ) : a?.matched ? (
            <PointsLine points={a.points} parts={["100 match", `${a.thrift} thrift`, `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <PointsLine points={0} parts={[]} multiplier={1} missText="Time's up" />
          )
        }
        score={quiz.score}
        timer={phase === "ask" ? { key: `t${index}`, ms: r.ms } : null}
      />

      <div className={s.play}>
        <div className={`${k.stage} ${s.stage}`} data-tone={a ? (a.correct ? "right" : a.matched ? "ok" : "wrong") : "idle"}>
          <Scene r={r} h={phase === "reveal" && a && !a.correct ? r.example : h} />
          {phase === "reveal" && a && !a.correct && <span className={s.tag}>A stack at par ({r.par})</span>}
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side}>
          <div className={s.plan} style={{ "--n": r.n, "--h": r.maxH } as CSSProperties} key={`p${index}`}>
            <span className={s.corner} aria-hidden>
              <span>front shadow ↑</span>
              <span>← side shadow</span>
            </span>
            <div className={s.frontStrip} aria-label={`Front shadow: ${r.front.join(", ")}`}>
              {r.front.map((v, x) => (
                <div key={x} className={s.col}>
                  {Array.from({ length: r.maxH }, (_, z) => {
                    const want = z < v;
                    const have = z < front[x]!;
                    return <span key={z} className={s.sq} data-s={want && have ? "hit" : want ? "need" : have ? "over" : undefined} />;
                  })}
                </div>
              ))}
            </div>
            <div className={s.sideStrip} aria-label={`Side shadow: ${r.side.join(", ")}`}>
              {r.side.map((v, y) => (
                <div key={y} className={s.row}>
                  {Array.from({ length: r.maxH }, (_, z) => {
                    const want = z < v;
                    const have = z < side[y]!;
                    return <span key={z} className={s.sq} data-s={want && have ? "hit" : want ? "need" : have ? "over" : undefined} />;
                  })}
                </div>
              ))}
            </div>
            <div className={s.grid} data-testid="cast-grid">
              {h.map((row, y) =>
                row.map((v, x) => (
                  <button
                    key={`${x},${y}`}
                    type="button"
                    className={s.cell}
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
                    {v > 0 && <span className={s.height}>{v}</span>}
                    {phase === "reveal" && a && !a.correct && r.example[y]![x]! > 0 && <span className={s.hintNum}>{r.example[y]![x]}</span>}
                  </button>
                )),
              )}
            </div>
            <span className={s.lampTag} data-pos="front" aria-hidden>
              ☀
            </span>
            <span className={s.lampTag} data-pos="side" aria-hidden>
              ☀
            </span>
          </div>
        </div>
      </div>

      <div className={s.footer}>
        <span className={s.hint}>
          {phase === "ask" ? (
            <>
              <b className="num">{cubes}</b> cubes · {status}
            </>
          ) : a?.matched ? (
            a.correct ? (
              `At par: ${a.cubes} cubes. A tower can serve both shadows at once.`
            ) : (
              `${a.cubes} cubes against par ${r.par}. Small numbers show a stack at par.`
            )
          ) : (
            "The shadows didn't match. Small numbers show a stack at par."
          )}
        </span>
        {phase === "ask" ? (
          <button type="button" className={s.primary} onClick={() => submit(false)} disabled={!matched} data-testid="cast-done">
            Done
          </button>
        ) : (
          <button type="button" className={k.next} onClick={quiz.next} ref={focusNoScroll} data-testid="next">
            {index + 1 < ROUNDS ? "Next stack" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
