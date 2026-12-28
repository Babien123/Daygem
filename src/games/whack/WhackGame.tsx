"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import a from "@/games/kit/ArcadeField.module.css";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Bomb, Gem, cutOf, lightOf } from "./Art";
import { createPops, DURATION_MS, HOLES, type Kind, LIVES, type Pop, scoreWhack, type Whack } from "./logic";
import { layOut } from "./slab";
import { Garden } from "./Garden";
import s from "./Whack.module.css";

const KEYS = ["q", "w", "e", "a", "s", "d", "z", "x", "c"];
const PAD = ["7", "8", "9", "4", "5", "6", "1", "2", "3"];
/** Wider than this and the holes lie too far apart; taller and it stops looking like a board. */
const WIDEST = 1.7;
const TALLEST = 1.5;
/** Garden that always shows beside and below the lawn, px. */
const AIR = 10;

interface Fx {
  id: number;
  hole: number;
  kind: Kind | "miss";
  color: string;
  text: string;
}

export function WhackGame({ seed, onFinish }: GameViewProps) {
  const pops = useMemo(() => createPops(seed), [seed]);
  const [up, setUp] = useState<(Pop | null)[]>(() => Array(HOLES).fill(null));
  const upRef = useRef<(Pop | null)[]>(Array(HOLES).fill(null));
  const shownAt = useRef<number[]>([]);
  const [results, setResults] = useState<Whack[]>([]);
  const resultsRef = useRef<Whack[]>([]);
  const streak = useRef(0);
  const [lives, setLives] = useState(LIVES);
  const livesRef = useRef(LIVES);
  const [fx, setFx] = useState<Fx[]>([]);
  const fxId = useRef(0);
  const [over, setOver] = useState<null | "time" | "lives">(null);
  const overRef = useRef(false);
  const start = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  // The slab takes the space there is, on any screen.
  const [size, setSize] = useState({ w: 340, h: 460 });
  useLayoutEffect(() => {
    const room = roomRef.current!;
    const measure = () => {
      const { width, height } = { width: room.clientWidth - AIR * 2, height: room.clientHeight - AIR };
      if (width > 0 && height > 0) setSize({ w: Math.round(Math.min(width, height * WIDEST)), h: Math.round(Math.min(height, width * TALLEST)) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(room);
    return () => ro.disconnect();
  }, []);
  const slab = useMemo(() => layOut(size.w, size.h), [size]);

  const record = useCallback((w: Whack) => {
    resultsRef.current = [...resultsRef.current, w];
    setResults(resultsRef.current);
  }, []);
  const addFx = useCallback((f: Omit<Fx, "id">) => {
    const id = ++fxId.current;
    setFx((list) => [...list.slice(-7), { ...f, id }]);
  }, []);

  const end = useCallback((why: "time" | "lives") => {
    if (overRef.current) return;
    overRef.current = true;
    upRef.current = Array(HOLES).fill(null);
    setUp(upRef.current);
    setOver(why);
    sfx.timeUp();
  }, []);

  // The clock: spawn and sink pops by elapsed time (not frames).
  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    start.current = performance.now();
    let next = 0;
    let raf = 0;
    const tick = () => {
      if (overRef.current) return;
      const now = performance.now();
      const el = Math.max(0, now - start.current);
      let changed = false;
      for (let h = 0; h < HOLES; h++) {
        const p = upRef.current[h];
        if (p && el >= p.atMs + p.lifeMs) {
          upRef.current[h] = null;
          changed = true;
          if (p.kind !== "bomb") {
            streak.current = 0;
            record(scoreWhack(p.kind, "miss", null, 0));
            addFx({ hole: h, kind: "miss", color: "", text: "missed" });
          }
        }
      }
      while (next < pops.length && pops[next]!.atMs <= el) {
        const p = pops[next++]!;
        upRef.current[p.hole] = p;
        shownAt.current[p.index] = now;
        changed = true;
      }
      if (changed) setUp([...upRef.current]);
      if (el >= DURATION_MS) return end("time");
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [pops, record, addFx, end]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = resultsRef.current;
      onFinish({ score: sumPoints(all), rounds: compactRounds(all), durationMs: Math.round(performance.now() - start.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const whack = useCallback(
    (h: number) => {
      if (overRef.current) return;
      const p = upRef.current[h];
      if (!p) {
        sfx.tap();
        return;
      }
      upRef.current[h] = null;
      setUp([...upRef.current]);
      if (p.kind === "bomb") {
        streak.current = 0;
        record(scoreWhack("bomb", "hit", null, 0));
        livesRef.current -= 1;
        setLives(livesRef.current);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          boardRef.current?.animate(
            [{ transform: "translate(0,0)" }, { transform: "translate(-11px,6px) rotate(-0.8deg)" }, { transform: "translate(10px,-7px) rotate(0.7deg)" }, { transform: "translate(-6px,3px)" }, { transform: "translate(0,0)" }],
            { duration: 380, easing: "ease-out" },
          );
        addFx({ hole: h, kind: "bomb", color: "#ff7a2e", text: "BOOM" });
        sfx.thud();
        if (livesRef.current <= 0) end("lives");
        return;
      }
      const w = scoreWhack(p.kind, "hit", performance.now() - (shownAt.current[p.index] ?? 0), streak.current);
      streak.current += 1;
      record(w);
      addFx({ hole: h, kind: p.kind, color: lightOf(cutOf(p.kind, p.index)), text: `+${w.points}` });
      if (p.kind === "gold") sfx.coin();
      else sfx.hit(Math.min(5, streak.current - 1));
    },
    [record, addFx, end],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      let h = KEYS.indexOf(e.key.toLowerCase());
      if (h < 0) h = PAD.indexOf(e.key);
      if (h < 0) return;
      e.preventDefault();
      whack(h);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [whack]);

  const hits = results.filter((r) => r.outcome === "hit").length;
  const st = streak.current;

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={hits}
        label="Gems"
        prompt={st > 1 ? <ComboChip streak={st} multiplier={comboMultiplier(st)} /> : "Tap the gems, never the bombs"}
        score={sumPoints(results)}
        timer={over ? null : { key: "whack", ms: DURATION_MS, tone: "accent" }}
        lives={{ left: lives, total: LIVES }}
      />
      <div className={`${k.stage} ${s.room}`} ref={roomRef}>
        <div className={s.board} ref={boardRef} data-testid="whack-board" data-over={over ?? undefined} style={{ width: size.w, height: size.h }}>
          <Garden w={size.w} h={size.h} top={slab.top} near={slab.near} />
          <svg className={s.slab} width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} aria-hidden>
            <defs>
              <linearGradient id="whack-face" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#1fae78" />
                <stop offset="0.45" stopColor="#38d690" />
                <stop offset="1" stopColor="#0f9a63" />
              </linearGradient>
              <linearGradient id="whack-front" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#0c7f55" />
                <stop offset="1" stopColor="#045036" />
              </linearGradient>
              <linearGradient id="whack-pit" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#034a35" />
                <stop offset="1" stopColor="#0a7a55" />
              </linearGradient>
              <radialGradient id="whack-lamp" cx="0.5" cy="0.36" r="0.56">
                <stop offset="0" stopColor="#c8ffd2" stopOpacity="0.75" />
                <stop offset="1" stopColor="#c8ffd2" stopOpacity="0" />
              </radialGradient>
            </defs>
            <path d={slab.front} fill="url(#whack-front)" />
            <path d={slab.face} fill="url(#whack-face)" />
            <path d={slab.stripes} fill="#c8ffd2" opacity="0.13" />
            <path d={slab.face} fill="url(#whack-lamp)" />
            <path d={slab.rim} fill="none" stroke="#eaffd9" strokeWidth="2.6" strokeLinecap="round" />
            <path d={`M4,${slab.near - 1} H${size.w - 4}`} stroke="#8df5c0" strokeWidth="2.6" strokeLinecap="round" />
            {slab.holes.map((o, i) => (
              <g key={i}>
                <ellipse cx={o.x} cy={o.y + 3} rx={o.rx + 4} ry={o.ry + 3.6} fill="#b8ffc4" opacity="0.72" />
                <ellipse cx={o.x} cy={o.y} rx={o.rx + 1} ry={o.ry + 1} fill="#035238" />
                <ellipse cx={o.x} cy={o.y + o.ry * 0.16} rx={o.rx * 0.95} ry={o.ry * 0.86} fill="url(#whack-pit)" />
              </g>
            ))}
            <path className={s.heat} data-on={st >= 5 || undefined} d={slab.face} fill="none" stroke="#ffcb3a" strokeWidth="5" strokeLinejoin="round" />
          </svg>
          {up.map((p, h) => {
            const o = slab.holes[h]!;
            const at = { "--x": `${o.x - o.cell.left}px`, "--y": `${o.y - o.cell.top}px`, "--rx": `${o.rx}px`, "--ry": `${o.ry}px`, ...o.cell };
            return (
              <button
                key={h}
                type="button"
                className={s.hole}
                style={at as CSSProperties}
                data-hole={h}
                data-kind={p?.kind ?? "empty"}
                aria-label={`Hole ${h + 1}`}
                onPointerDown={(e) => {
                  e.preventDefault();
                  whack(h);
                }}
                disabled={!!over}
              >
                <span className={s.pool} />
                <span className={s.clip}>
                  {p && (
                    <span key={p.index} className={s.item} data-kind={p.kind} style={{ animationDuration: `${p.lifeMs}ms`, "--light": p.kind === "bomb" ? "#ff4b3a" : lightOf(cutOf(p.kind, p.index)) } as CSSProperties}>
                      {p.kind === "bomb" ? <Bomb spark={s.fuse} /> : <Gem cut={cutOf(p.kind, p.index)} />}
                    </span>
                  )}
                </span>
                <span className={`${k.keycap} ${s.key}`}>{KEYS[h]!.toUpperCase()}</span>
              </button>
            );
          })}
          {fx.map((f) => {
            const o = slab.holes[f.hole]!;
            return (
              <div key={f.id} className={s.fx} data-kind={f.kind} style={{ "--x": `${o.x}px`, "--y": `${o.y}px`, "--rx": `${o.rx}px`, "--ry": `${o.ry}px`, "--c": f.color } as CSSProperties} aria-hidden>
                {f.kind !== "miss" && <Burst kind={f.kind} id={f.id} />}
                <FloatText x={(o.x / size.w) * 100} y={((o.y - o.rx * 1.5) / size.h) * 100} text={f.text} tone={f.kind === "gold" ? "gold" : f.kind === "gem" ? "good" : "bad"} />
              </div>
            );
          })}
          {over && (
            <div className={a.banner}>
              <b>{over === "time" ? "Time!" : "Out of lives"}</b>
              <small>
                {hits} gems · {results.filter((r) => r.outcome === "bomb").length} bombs
              </small>
            </div>
          )}
        </div>
      </div>
      <p className={`${k.hint} ${s.hint}`}>Gold gems vanish fastest. On a keyboard: Q W E / A S D / Z X C.</p>
    </div>
  );
}

/** A gem goes to pieces that fly up and drop back on the grass; a bomb goes up in smoke. Both send a ring over the ground. */
function Burst({ kind, id }: { kind: Kind; id: number }) {
  const n = kind === "gem" ? 9 : 14;
  return (
    <>
      <span className={s.ring} />
      {kind === "bomb" ? <span className={s.blast} /> : <span className={s.flash} />}
      {kind === "gold" && <span className={s.rays} />}
      {Array.from({ length: n }, (_, i) => {
        // The same bomb never goes off the same way twice, but every piece stays put while it flies.
        const r = ((id * 37 + i * 61) % 100) / 100;
        const side = (i / (n - 1)) * 2 - 1;
        const piece = { "--dx": `${(side * (0.9 + r * 0.9)).toFixed(2)}`, "--up": `${(0.8 + ((r * 7) % 1) * 1.1 - Math.abs(side) * 0.35).toFixed(2)}`, "--turn": `${(side < 0 ? -1 : 1) * (200 + r * 420)}deg`, "--s": `${(0.7 + ((r * 3) % 1) * 0.7).toFixed(2)}` };
        return (
          <span key={i} className={s.piece} data-round={kind === "bomb" || undefined} data-lit={i % 3 === 0 || undefined} style={piece as CSSProperties}>
            <i />
          </span>
        );
      })}
    </>
  );
}
