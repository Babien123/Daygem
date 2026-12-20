"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { BIN_TOP, BIN_X, binOf, createGems, distAt, type Drop, FORK_A, FORK_B, type Gem, GEMS, H, lengthOf, needA, needB, placeOf, type Route, scoreDrop, SEGS, type Way, W } from "./logic";
import s from "./Junction.module.css";

const COLORS = ["#3ee6c1", "#ffc24d", "#ff6b8a"] as const;
const NAMES = ["Teal", "Amber", "Rose"] as const;
const path = (pts: readonly (readonly [number, number])[]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(" ");
const RAILS = {
  entry: path(SEGS.entry.pts),
  left: path(SEGS.left.pts),
  right: path(SEGS.right.pts),
  rightLeft: path(SEGS.rightLeft.pts),
  rightRight: path(SEGS.rightRight.pts),
};
const pctX = (x: number) => (x / W) * 100;
const pctY = (y: number) => (y / H) * 100;

function Shape({ c }: { c: number }) {
  return (
    <svg viewBox="0 0 20 20" aria-hidden>
      {c === 0 && <circle cx="10" cy="10" r="7.5" fill={COLORS[0]} stroke="#eafffa" strokeOpacity="0.6" strokeWidth="1.2" />}
      {c === 1 && <polygon points="10,1.5 18.5,10 10,18.5 1.5,10" fill={COLORS[1]} stroke="#fff6dc" strokeOpacity="0.6" strokeWidth="1.2" strokeLinejoin="round" />}
      {c === 2 && <polygon points="10,2 18.5,17 1.5,17" fill={COLORS[2]} stroke="#ffe6ec" strokeOpacity="0.6" strokeWidth="1.2" strokeLinejoin="round" />}
    </svg>
  );
}

interface Fx {
  id: number;
  bin: number;
  ok: boolean;
  text: string;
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
    else sfx.wrong();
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
          node.style.left = `${pctX(p[0])}%`;
          node.style.top = `${pctY(p[1])}%`;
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
      const k = e.key.toLowerCase();
      const which = k === "f" || k === "1" ? "a" : k === "j" || k === "2" ? "b" : null;
      if (!which) return;
      e.preventDefault();
      flip(which);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flip]);

  const st = streakOf(results, (r) => r.ok);
  const lever = (way: Way) => (way === "L" ? -40 : 40);

  return (
    <div className={s.game} ref={rootRef} data-testid="junction">
      <GameHud round={Math.min(GEMS, results.length + 1)} rounds={GEMS} label="Gem" prompt={<ComboChip streak={st} multiplier={comboMultiplier(st)} />} score={sumPoints(results)} timer={null} />
      <div className={s.board} ref={boardRef} data-testid="junction-board" data-switch-a={sw.a} data-switch-b={sw.b} data-over={over || undefined}>
        <svg className={s.rails} viewBox={`0 0 ${W} ${H}`} aria-hidden>
          {BIN_X.map((x, i) => (
            <g key={i} className={s.bin}>
              <rect x={x - 11} y={BIN_TOP} width="22" height="13" rx="3" fill="#15151a" stroke={COLORS[i]} strokeOpacity="0.7" strokeWidth="0.8" />
              <rect x={x - 11} y={BIN_TOP} width="22" height="3" rx="1.5" fill={COLORS[i]} opacity="0.35" />
            </g>
          ))}
          {(["entry", "left", "right", "rightLeft", "rightRight"] as const).map((k) => (
            <path key={k} d={RAILS[k]} className={s.bed} />
          ))}
          <path d={RAILS.entry} className={s.live} />
          <path d={RAILS.left} className={s.rail} data-on={sw.a === "L" || undefined} />
          <path d={RAILS.right} className={s.rail} data-on={sw.a === "R" || undefined} />
          <path d={RAILS.rightLeft} className={s.rail} data-on={(sw.a === "R" && sw.b === "L") || undefined} data-half={(sw.a !== "R" && sw.b === "L") || undefined} />
          <path d={RAILS.rightRight} className={s.rail} data-on={(sw.a === "R" && sw.b === "R") || undefined} data-half={(sw.a !== "R" && sw.b === "R") || undefined} />
        </svg>
        {BIN_X.map((x, i) => (
          <span key={i} className={s.binIcon} style={{ left: `${pctX(x)}%`, top: `${pctY(BIN_TOP + 8)}%` }} aria-hidden>
            <Shape c={i} />
          </span>
        ))}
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
            style={{ left: `${pctX(SEGS.entry.pts[0]![0])}%`, top: `${pctY(SEGS.entry.pts[0]![1])}%` }}
            aria-hidden
          >
            <Shape c={g.color} />
          </span>
        ))}
        {(["a", "b"] as const).map((k) => {
          const f = k === "a" ? FORK_A : FORK_B;
          return (
            <button
              key={k}
              type="button"
              className={s.switch}
              data-testid={`junction-switch-${k}`}
              data-way={sw[k]}
              aria-label={`Switch ${k === "a" ? 1 : 2}: points ${sw[k] === "L" ? "left" : "right"}`}
              style={{ left: `${pctX(f[0])}%`, top: `${pctY(f[1])}%` }}
              disabled={over}
              onPointerDown={(e) => {
                e.preventDefault();
                flip(k);
              }}
            >
              <svg viewBox="-10 -10 20 20" aria-hidden>
                <g style={{ transform: `rotate(${lever(sw[k])}deg)` }} className={s.lever}>
                  <line x1="0" y1="0" x2="0" y2="6.5" />
                  <polygon points="-3,4.5 3,4.5 0,8.5" />
                </g>
              </svg>
              <span className={s.key}>{k === "a" ? "F" : "J"}</span>
            </button>
          );
        })}
        {fx.map((f) => (
          <span key={f.id} className={s.fx}>
            {f.ok && <Sparks x={pctX(BIN_X[f.bin]!)} y={pctY(BIN_TOP + 4)} color={COLORS[f.bin]!} count={9} spread={46} />}
            <FloatText x={pctX(BIN_X[f.bin]!)} y={pctY(BIN_TOP - 6)} text={f.text} tone={f.ok ? "good" : "bad"} />
          </span>
        ))}
        {over && <div className={s.banner}>{results.every((r) => r.ok) ? "Clean sweep" : "All sorted"}</div>}
      </div>
      <div className={s.pads}>
        {(["a", "b"] as const).map((k) => (
          <button
            key={k}
            type="button"
            className={s.pad}
            data-testid={`junction-pad-${k}`}
            disabled={over}
            onPointerDown={(e) => {
              e.preventDefault();
              flip(k);
            }}
          >
            <span className={s.padArrow} data-way={sw[k]} aria-hidden>
              {sw[k] === "L" ? "↙" : "↘"}
            </span>
            Switch {k === "a" ? 1 : 2}
            <span className={s.padKey}>{k === "a" ? "F" : "J"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
