"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { BIN_TOP, BIN_X, binOf, createGems, distAt, type Drop, FORK_A, FORK_B, type Gem, GEMS, H, lengthOf, needA, needB, placeOf, type Route, scoreDrop, SEGS, type Way, W } from "./logic";
import s from "./Junction.module.css";
import { Hall, Wheels } from "./Works";

/** What a gem and its cup are made of: light, body, shade. */
const PAINT = [
  { hi: "#c9fff0", mid: "#27dbb4", lo: "#0a9079" },
  { hi: "#fff0b4", mid: "#ffbb2b", lo: "#d5740a" },
  { hi: "#ffd9e3", mid: "#ff5a84", lo: "#c4174b" },
] as const;
const NAMES = ["Teal", "Amber", "Rose"] as const;
const path = (pts: readonly (readonly [number, number])[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
const PIPES = {
  entry: path(SEGS.entry.pts),
  left: path(SEGS.left.pts),
  right: path(SEGS.right.pts),
  rightLeft: path(SEGS.rightLeft.pts),
  rightRight: path(SEGS.rightRight.pts),
};
/** Every pipe as one line, so a see-through layer does not get thicker where two of them meet. */
const TREE = Object.values(PIPES).join(" ");
const pctX = (x: number) => (x / W) * 100;
const pctY = (y: number) => (y / H) * 100;
/** The lever's angle: down and to the left, or down and to the right. */
const LEAN = { L: 42, R: -42 } as const;

const OUTLINE = [null, "M0,-10.4 L9.6,0 L0,10.4 L-9.6,0Z", "M0,-10 L10.2,7.4 L-10.2,7.4Z"] as const;
/** The gems are told apart by shape as well as colour: a ball, a diamond, a triangle. */
function Shape({ c }: { c: number }) {
  if (c === 0)
    return (
      <>
        <circle r="8.8" fill={PAINT[0].hi} />
        <circle r="8.8" fill="url(#junction-ball)" stroke={PAINT[0].hi} strokeWidth="1.1" />
        <ellipse cx="-3" cy="-3.8" rx="2.9" ry="1.9" fill="#fff" opacity="0.92" transform="rotate(-34 -3 -3.8)" />
      </>
    );
  return (
    <>
      <path d={OUTLINE[c]!} fill={PAINT[c]!.hi} />
      <path d={OUTLINE[c]!} fill={`url(#junction-g${c})`} />
      <path d={c === 1 ? "M0,-10.4 L-9.6,0 L0,0Z" : "M0,-10 L0,2.4 L-10.2,7.4Z"} fill="#fff" opacity="0.42" />
      <path d={c === 1 ? "M0,0 L9.6,0 L0,10.4Z" : "M0,2.4 L10.2,7.4 L-10.2,7.4Z"} fill={PAINT[c]!.lo} opacity="0.62" />
      <path d={OUTLINE[c]!} fill="none" stroke={PAINT[c]!.hi} strokeWidth="1.4" strokeLinejoin="round" />
    </>
  );
}

interface Fx {
  id: number;
  bin: number;
  ok: boolean;
  text: string;
}

/** The front of a cup. Gems drop in behind it. */
function Cup({ i, last }: { i: number; last?: Fx }) {
  const x = BIN_X[i]!;
  return (
    <g key={last?.id ?? 0} className={s.cup} data-last={last ? (last.ok ? "right" : "wrong") : undefined} style={{ transformOrigin: `${x}px ${BIN_TOP + 14}px` }}>
      <path d={`M${x - 11},${BIN_TOP - 1.5} h22 l-2.1,13 q-0.5,2.6 -3.2,2.6 h-11.4 q-2.7,0 -3.2,-2.6Z`} fill={`url(#junction-c${i})`} stroke={PAINT[i]!.hi} strokeWidth="0.5" />
      <path d={`M${x - 8.8},${BIN_TOP + 1.6} l1.6,9.6`} stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
      <rect x={x - 12} y={BIN_TOP - 3.4} width="24" height="4" rx="2" fill={`url(#junction-c${i})`} stroke={PAINT[i]!.hi} strokeWidth="0.6" />
      <g transform={`translate(${x} ${BIN_TOP + 7}) scale(0.42)`}>{i === 0 ? <circle r="8.6" fill="#fff" /> : <path d={OUTLINE[i]!} fill="#fff" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />}</g>
    </g>
  );
}

export function JunctionGame({ seed, onFinish }: GameViewProps) {
  const gems = useMemo(() => createGems(seed), [seed]);
  const [active, setActive] = useState<Gem[]>([]);
  const activeRef = useRef<Gem[]>([]);
  const routes = useRef(new Map<number, Route>());
  const [sw, setSw] = useState<{ a: Way; b: Way }>({ a: "L", b: "L" });
  const swRef = useRef<{ a: Way; b: Way }>({ a: "L", b: "L" });
  const [results, setResults] = useState<Drop[]>([]);
  const resultsRef = useRef<Drop[]>([]);
  const [fx, setFx] = useState<Fx[]>([]);
  const fxId = useRef(0);
  const [over, setOver] = useState(false);
  const overRef = useRef(false);
  const start = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const gemRefs = useRef(new Map<number, HTMLElement>());

  const land = useCallback((g: Gem, bin: number) => {
    const res = scoreDrop(g.color, bin, streakOf(resultsRef.current, (r) => r.ok));
    resultsRef.current = [...resultsRef.current, res];
    setResults(resultsRef.current);
    activeRef.current = activeRef.current.filter((x) => x !== g);
    setActive(activeRef.current);
    const id = ++fxId.current;
    setFx((list) => [...list.slice(-5), { id, bin, ok: res.ok, text: res.ok ? `+${res.points}` : `${NAMES[g.color]}!` }]);
    if (res.ok) sfx.hit(Math.min(5, streakOf(resultsRef.current, (r) => r.ok) - 1));
    else {
      sfx.wrong();
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        boardRef.current?.animate([{ transform: "translate(0,0)" }, { transform: "translate(-7px,2px)" }, { transform: "translate(5px,-2px)" }, { transform: "translate(0,0)" }], { duration: 280, easing: "ease-out" });
    }
    if (resultsRef.current.length >= GEMS) {
      overRef.current = true;
      setOver(true);
    }
  }, []);

  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    start.current = performance.now();
    let next = 0;
    let raf = 0;
    const tick = () => {
      if (overRef.current) return;
      const el = Math.max(0, performance.now() - start.current);
      const D = distAt(el);
      let spawned = false;
      while (next < gems.length && gems[next]!.atMs <= el) {
        const g = gems[next++]!;
        routes.current.set(g.index, {});
        activeRef.current = [...activeRef.current, g];
        spawned = true;
      }
      if (spawned) setActive(activeRef.current);
      let wantA = "";
      let wantB = "";
      for (const g of activeRef.current) {
        const r = routes.current.get(g.index)!;
        const d = D - g.spawnDist;
        if (!r.a && d >= SEGS.entry.len) r.a = swRef.current.a;
        if (r.a === "R" && !r.b && d >= SEGS.entry.len + SEGS.right.len) r.b = swRef.current.b;
        if ((r.a === "L" || r.b) && d >= lengthOf(r)) {
          land(g, binOf(r));
          continue;
        }
        if (!r.a && !wantA) wantA = needA(g.color);
        if (r.a === "R" && !r.b && !wantB) wantB = needB(g.color);
        const node = gemRefs.current.get(g.index);
        if (node) {
          const p = placeOf(d, r);
          const q = placeOf(d - 3, r);
          node.style.setProperty("--x", pctX(p[0]).toFixed(2));
          node.style.setProperty("--y", pctY(p[1]).toFixed(2));
          node.style.setProperty("--turn", `${((Math.atan2(q[0] - p[0], p[1] - q[1]) * 180) / Math.PI).toFixed(1)}deg`);
        }
      }
      const board = boardRef.current;
      if (board) {
        if (board.dataset.needA !== wantA) board.dataset.needA = wantA;
        if (board.dataset.needB !== wantB) board.dataset.needB = wantB;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [gems, land]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = resultsRef.current;
      onFinish({ perfect: all.every((r) => r.ok), score: sumPoints(all), rounds: compactRounds(all), durationMs: Math.round(performance.now() - start.current) });
    }, 1100);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const flip = useCallback((which: "a" | "b") => {
    if (overRef.current) return;
    const nextWay: Way = swRef.current[which] === "L" ? "R" : "L";
    swRef.current = { ...swRef.current, [which]: nextWay };
    setSw(swRef.current);
    sfx.toggle(nextWay === "R");
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      const which = key === "f" || key === "1" ? "a" : key === "j" || key === "2" ? "b" : null;
      if (!which) return;
      e.preventDefault();
      flip(which);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flip]);

  const st = streakOf(results, (r) => r.ok);
  const right = results.filter((r) => r.ok).length;
  const lastWrong = fx.findLast((f) => !f.ok);

  return (
    <div className={s.game} ref={rootRef} data-testid="junction">
      <GameHud round={Math.min(GEMS, results.length + 1)} rounds={GEMS} label="Gem" prompt={st > 1 ? <ComboChip streak={st} multiplier={comboMultiplier(st)} /> : "Every gem to its own cup"} score={sumPoints(results)} />
      <div className={`${k.stage} ${s.play}`}>
        <Hall />
        <div className={s.room}>
          <div className={`${k.stage} ${s.board}`} ref={boardRef} data-testid="junction-board" data-switch-a={sw.a} data-switch-b={sw.b} data-over={over || undefined}>
            <Wheels />
            <svg className={s.pipes} viewBox={`0 0 ${W} ${H}`} aria-hidden>
              {/* The lightest shade lies flat under these: a light stop turns black on phones that force dark pages. */}
              <defs>
                <radialGradient id="junction-ball" cx="34%" cy="28%" r="80%">
                  <stop offset="0" stopColor={PAINT[0].mid} stopOpacity="0" />
                  <stop offset="0.42" stopColor={PAINT[0].mid} />
                  <stop offset="1" stopColor={PAINT[0].lo} />
                </radialGradient>
                {PAINT.map((c, i) => (
                  <linearGradient key={i} id={`junction-g${i}`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor={c.mid} stopOpacity="0" />
                    <stop offset="0.45" stopColor={c.mid} />
                    <stop offset="1" stopColor={c.lo} />
                  </linearGradient>
                ))}
                {PAINT.map((c, i) => (
                  <linearGradient key={i} id={`junction-c${i}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor={c.mid} />
                    <stop offset="1" stopColor={c.lo} />
                  </linearGradient>
                ))}
                <linearGradient id="junction-knob" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#c9b4ff" stopOpacity="0" />
                  <stop offset="0.45" stopColor="#c9b4ff" />
                  <stop offset="1" stopColor="#8a63f5" />
                </linearGradient>
              </defs>
              {BIN_X.map((x, i) => (
                <g key={i}>
                  <ellipse cx={x} cy={H - 2.2} rx="12.5" ry="1.9" className={s.shade} />
                  <ellipse cx={x} cy={BIN_TOP - 2.6} rx="11.4" ry="2.6" fill={PAINT[i]!.lo} />
                </g>
              ))}
              <path d={TREE} className={s.shade} data-line transform="translate(0 1.7)" />
              <path d={TREE} className={s.rim} />
              <path d={TREE} className={s.glass} />
              {(["entry", "left", "right", "rightLeft", "rightRight"] as const).map((id) => {
                const on = id === "entry" || (id === "left" ? sw.a === "L" : id === "right" ? sw.a === "R" : sw.b === (id === "rightLeft" ? "L" : "R"));
                // Behind a switch that points away, the second one only glows: that way is set, but nothing comes there now.
                const half = on && (id === "rightLeft" || id === "rightRight") && sw.a !== "R";
                return (
                  <g key={id} className={s.lit} data-on={on ? (half ? "half" : "full") : undefined}>
                    <path d={PIPES[id]} />
                    <path d={PIPES[id]} />
                  </g>
                );
              })}
              <path d={TREE} className={s.gloss} transform="translate(-2.5 0)" />
            </svg>
            {active.map((g) => (
              <span
                key={g.index}
                ref={(el) => {
                  if (el) gemRefs.current.set(g.index, el);
                  else gemRefs.current.delete(g.index);
                }}
                className={s.gem}
                data-testid="junction-gem"
                data-color={g.color}
                aria-hidden
              >
                <span className={s.tail} />
                <svg viewBox="-12 -12 24 24">
                  <Shape c={g.color} />
                </svg>
              </span>
            ))}
            <svg className={`${s.pipes} ${s.front}`} viewBox={`0 0 ${W} ${H}`} aria-hidden>
              <path d="M36,-3 H64 L59,5.6 Q58,8.4 55,8.4 H45 Q42,8.4 41,5.6Z" className={s.funnel} />
              <rect x="43.6" y="6.6" width="12.8" height="3.6" rx="1.8" className={s.lip} />
              {BIN_X.map((_, i) => (
                <Cup key={i} i={i} last={fx.findLast((f) => f.bin === i)} />
              ))}
            </svg>
            {(["a", "b"] as const).map((id) => {
              const f = id === "a" ? FORK_A : FORK_B;
              return (
                <button
                  key={id}
                  type="button"
                  className={s.switch}
                  data-testid={`junction-switch-${id}`}
                  data-way={sw[id]}
                  aria-label={`Switch ${id === "a" ? 1 : 2}: points ${sw[id] === "L" ? "left" : "right"}`}
                  style={{ left: `${pctX(f[0])}%`, top: `${pctY(f[1])}%` }}
                  disabled={over}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    flip(id);
                  }}
                >
                  <svg viewBox="-12 -12 24 24" aria-hidden>
                    <circle cy="1.6" r="10.2" className={s.shade} />
                    <circle r="10" fill="#fbf7ff" />
                    <circle r="10" fill="url(#junction-knob)" />
                    <circle r="9.6" fill="none" stroke="#fff" strokeWidth="0.8" />
                    <circle r="6.9" className={s.dial} />
                    <g className={s.lever} style={{ transform: `rotate(${LEAN[sw[id]]}deg)` }}>
                      <path d="M0,-1 V7.4" className={s.arm} data-edge />
                      <path d="M-4.4,5.4 H4.4 L0,11.6Z" className={s.tip} data-edge />
                      <path d="M0,-1 V7" className={s.arm} />
                      <path d="M-3.6,5.8 H3.6 L0,10.8Z" className={s.tip} />
                    </g>
                    <circle r="1.9" fill="#fff" />
                  </svg>
                  <span className={`${k.keycap} ${s.key}`}>{id === "a" ? "F" : "J"}</span>
                </button>
              );
            })}
            {fx.map((f) => (
              <span key={f.id} className={s.fx}>
                {f.ok && <Sparks x={pctX(BIN_X[f.bin]!)} y={pctY(BIN_TOP - 2)} color={PAINT[f.bin]!.mid} count={12} spread={64} />}
                <FloatText x={pctX(BIN_X[f.bin]!)} y={pctY(BIN_TOP - 10)} text={f.text} tone={f.ok ? "good" : "bad"} />
              </span>
            ))}
            {lastWrong && <span key={`w${lastWrong.id}`} className={s.flash} aria-hidden />}
            <span className={s.heat} data-on={st >= 5 || undefined} aria-hidden />
            {over && (
              <div className={s.done}>
                <b>{right === GEMS ? "Clean sweep" : "All sorted"}</b>
                <small>
                  {right} of {GEMS} in the right cup
                </small>
              </div>
            )}
          </div>
        </div>
        {(["a", "b"] as const).map((id) => (
          <button
            key={id}
            type="button"
            className={`${k.tile} ${s.pad}`}
            data-tone="hero"
            data-pad={id}
            data-testid={`junction-pad-${id}`}
            disabled={over}
            onPointerDown={(e) => {
              e.preventDefault();
              flip(id);
            }}
          >
            <svg viewBox="-12 -12 24 24" className={s.padArrow} aria-hidden>
              <g style={{ transform: `rotate(${LEAN[sw[id]]}deg)` }}>
                <path d="M-3.1,-9.6 H3.1 V1 H8.6 L0,10.4 L-8.6,1 H-3.1Z" />
              </g>
            </svg>
            <span className={s.padText}>
              Switch {id === "a" ? 1 : 2}
              <span className={k.keycap}>{id === "a" ? "F" : "J"}</span>
            </span>
          </button>
        ))}
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        Set the switch before the gem gets there.<span className={k.keys}> On a keyboard: F and J.</span>
      </p>
    </div>
  );
}
