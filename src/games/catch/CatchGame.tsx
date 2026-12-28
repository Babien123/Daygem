"use client";

import { type CSSProperties, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import a from "@/games/kit/ArcadeField.module.css";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import { Scene } from "@/games/kit/Scene";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { DropArt } from "./Art";
import { type Catch, CATCH_Y, createDrops, type Drop, DURATION_MS, LANES, LIVES, scoreDrop } from "./logic";
import s from "./Catch.module.css";

/** Drops keep falling past the catcher line to the bottom; the animation spans this much of the field. */
const TOP = -0.1;
const SPAN = 1.22;
const KEYS: Record<string, number> = { "1": 0, "2": 1, "3": 2, a: 0, s: 1, d: 2 };
const laneX = (lane: number) => ((lane + 0.5) / LANES) * 100;
/** The lanes come from far away: at the top they stand this much closer to the middle, and what falls is this small. */
const LEAN = 9;
const FAR = 0.58;
/** How far a drop is past the catcher line when it leaves the field, in falls. */
const PAST = SPAN / (CATCH_Y - TOP);
/** Where the line left of lane `edge` is at height y, in a 100 x 100 field: the lines meet far above it. */
const edgeX = (edge: number, y: number) => 50 + (edge - 1.5) * (100 / LANES - (LEAN * (CATCH_Y * 100 - y)) / (CATCH_Y * 100 - TOP * 100));
const laneShape = (i: number) => {
  return `${edgeX(i, 0)},0 ${edgeX(i + 1, 0)},0 ${edgeX(i + 1, 100)},100 ${edgeX(i, 100)},100`;
};
/** The whole fall from TOP to TOP + SPAN, at the drop's speed. */
const fullMs = (d: Drop) => (d.fallMs * SPAN) / (CATCH_Y - TOP);

interface Live {
  drop: Drop;
  state: "falling" | "passed";
  /** ms the drop was already into its fall when it was put on screen (fixed, so re-renders never jump it) */
  lag: number;
}
interface Fx {
  id: number;
  lane: number;
  kind: "gem" | "gold" | "crash" | "drop";
  text: string;
}

export function CatchGame({ seed, onFinish }: GameViewProps) {
  const drops = useMemo(() => createDrops(seed), [seed]);
  const [live, setLive] = useState<Live[]>([]);
  const liveRef = useRef<Live[]>([]);
  const [lane, setLane] = useState(1);
  const laneRef = useRef(1);
  const [catches, setCatches] = useState<Catch[]>([]);
  const catchesRef = useRef<Catch[]>([]);
  const [lives, setLives] = useState(LIVES);
  const livesRef = useRef(LIVES);
  const streak = useRef(0);
  const [fx, setFx] = useState<Fx[]>([]);
  const fxId = useRef(0);
  const [over, setOver] = useState<null | "time" | "lives">(null);
  const overRef = useRef(false);
  const start = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLSpanElement>(null);

  const end = useCallback((why: "time" | "lives") => {
    if (overRef.current) return;
    overRef.current = true;
    setOver(why);
    sfx.timeUp();
  }, []);

  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    start.current = performance.now();
    let next = 0;
    let raf = 0;
    const tick = () => {
      if (overRef.current) return;
      const el = Math.max(0, performance.now() - start.current);
      let changed = false;
      while (next < drops.length && drops[next]!.atMs <= el) {
        liveRef.current = [...liveRef.current, { drop: drops[next]!, state: "falling", lag: Math.max(0, el - drops[next++]!.atMs) }];
        changed = true;
      }
      const keep: Live[] = [];
      for (const l of liveRef.current) {
        const d = l.drop;
        if (l.state === "falling" && el >= d.arriveMs) {
          changed = true;
          const caught = laneRef.current === d.lane;
          const id = ++fxId.current;
          if (d.kind === "rock") {
            if (caught) {
              const c = scoreDrop("rock", true, 0);
              streak.current = 0;
              catchesRef.current = [...catchesRef.current, c];
              livesRef.current -= 1;
              setLives(livesRef.current);
              setFx((f) => [...f.slice(-6), { id, lane: d.lane, kind: "crash", text: "CRASH" }]);
              sfx.thud();
              if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
                fieldRef.current?.animate(
                  [{ transform: "translate(0,0)" }, { transform: "translate(-10px,4px)" }, { transform: "translate(9px,-5px)" }, { transform: "translate(-5px,2px)" }, { transform: "translate(0,0)" }],
                  { duration: 360, easing: "ease-out" },
                );
              continue;
            }
            keep.push({ ...l, state: "passed" });
            continue;
          }
          const c = scoreDrop(d.kind, caught, streak.current);
          catchesRef.current = [...catchesRef.current, c];
          if (caught) {
            streak.current += 1;
            trayRef.current?.animate([{ transform: "translateY(9px) scale(1.12, 0.72)" }, { transform: "translateY(-5px) scale(0.95, 1.14)" }, { transform: "none" }], { duration: 300, easing: "ease-out" });
            setFx((f) => [...f.slice(-6), { id, lane: d.lane, kind: d.kind === "gold" ? "gold" : "gem", text: `+${c.points}` }]);
            if (d.kind === "gold") sfx.coin();
            else sfx.hit(Math.min(5, streak.current - 1));
            continue;
          }
          streak.current = 0;
          setFx((f) => [...f.slice(-6), { id, lane: d.lane, kind: "drop", text: "dropped" }]);
          sfx.back();
          keep.push({ ...l, state: "passed" });
          continue;
        }
        // Gone off the bottom.
        if (l.state === "passed" && el >= d.atMs + fullMs(d)) {
          changed = true;
          continue;
        }
        keep.push(l);
      }
      if (changed) {
        liveRef.current = keep;
        setLive(keep);
        setCatches(catchesRef.current);
      }
      if (livesRef.current <= 0) return end("lives");
      if (el >= DURATION_MS) return end("time");
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [drops, end]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = catchesRef.current;
      onFinish({ score: sumPoints(all), rounds: compactRounds(all), durationMs: Math.round(performance.now() - start.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const move = useCallback((to: number) => {
    if (overRef.current) return;
    const l = Math.max(0, Math.min(LANES - 1, to));
    if (l === laneRef.current) return;
    // It leans into the move, then rights itself.
    const way = Math.sign(l - laneRef.current);
    trayRef.current?.animate([{ transform: `skewX(${way * -16}deg) scaleX(1.12)` }, { transform: `skewX(${way * 7}deg)` }, { transform: "none" }], { duration: 260, easing: "ease-out" });
    laneRef.current = l;
    setLane(l);
    sfx.tap();
  }, []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      let to: number | undefined = KEYS[e.key.toLowerCase()];
      if (e.key === "ArrowLeft") to = laneRef.current - 1;
      if (e.key === "ArrowRight") to = laneRef.current + 1;
      if (to === undefined) return;
      e.preventDefault();
      move(to);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [move]);

  const caughtN = catches.filter((c) => c.outcome === "caught").length;
  const st = streak.current;

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={caughtN}
        label="Caught"
        prompt={st > 1 ? <ComboChip streak={st} multiplier={comboMultiplier(st)} /> : "Catch gems, dodge rocks"}
        score={sumPoints(catches)}
        timer={over ? null : { key: "catch", ms: DURATION_MS, tone: "accent" }}
        lives={{ left: lives, total: LIVES }}
      />
      <div className={s.room}>
        <div className={`${k.stage} ${s.field}`} ref={fieldRef} data-testid="catch-field" data-lane={lane} data-over={over ?? undefined} data-heat={st >= 5 || undefined}>
          <Scene kind="peaks" className={s.far} />
          <svg className={s.lanes} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="catch-shaft" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#aab2ff" stopOpacity="0" />
                <stop offset="1" stopColor="#aab2ff" stopOpacity="0.34" />
              </linearGradient>
              <linearGradient id="catch-beam" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#5dffc0" stopOpacity="0" />
                <stop offset="0.84" stopColor="#5dffc0" stopOpacity="0.62" />
                <stop offset="1" stopColor="#5dffc0" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            {Array.from({ length: LANES }, (_, i) => (
              <Fragment key={i}>
                {i !== 1 && <polygon points={laneShape(i)} fill="url(#catch-shaft)" opacity="0.6" />}
                {i === 1 && <polygon points={laneShape(i)} fill="url(#catch-shaft)" />}
                <polygon className={s.beam} data-on={i === lane || undefined} points={laneShape(i)} fill="url(#catch-beam)" />
              </Fragment>
            ))}
            <g className={s.edges}>
              {[1, 2].map((e) => (
                <line key={e} x1={edgeX(e, 0)} y1="0" x2={edgeX(e, 100)} y2="100" vectorEffect="non-scaling-stroke" />
              ))}
            </g>
          </svg>
          <span className={s.rain} aria-hidden />
          {Array.from({ length: LANES }, (_, i) => (
            <button
              key={i}
              type="button"
              className={s.lane}
              data-lane-button={i}
              data-active={i === lane || undefined}
              aria-label={`Lane ${i + 1}`}
              onPointerDown={(e) => {
                e.preventDefault();
                move(i);
              }}
              disabled={!!over}
              style={{ left: `${(i / LANES) * 100}%` }}
            >
              <span className={`${k.keycap} ${s.key}`}>{i + 1}</span>
            </button>
          ))}
          {live.map(({ drop: d, state, lag }) => (
            <span
              key={d.index}
              className={s.track}
              data-kind={d.kind}
              data-lane={d.lane}
              data-arrive={d.arriveMs}
              data-state={state}
              style={
                {
                  "--top": `${TOP * 100}%`,
                  "--end": `${(TOP + SPAN) * 100}%`,
                  "--lean": `${(1 - d.lane) * LEAN}cqw`,
                  "--past": 1 - PAST,
                  "--far": FAR,
                  "--near": FAR + (1 - FAR) * PAST,
                  left: `${laneX(d.lane)}%`,
                  animationDuration: `${fullMs(d)}ms`,
                  animationDelay: `${-lag}ms`,
                } as CSSProperties
              }
            >
              <span className={s.drop}>
                <DropArt kind={d.kind} />
              </span>
            </span>
          ))}
          <span className={s.catcher} style={{ transform: `translateX(${lane * 100}%)`, top: `${CATCH_Y * 100}%` }} aria-hidden>
            <span className={s.tray} ref={trayRef} />
          </span>
          {fx.map((f) => (
            <Fragment key={f.id}>
              {f.kind !== "drop" && (
                <>
                  <span className={s.glint} data-kind={f.kind} style={{ left: `${laneX(f.lane)}%`, top: `${CATCH_Y * 100}%` }} aria-hidden />
                  <Sparks x={laneX(f.lane)} y={CATCH_Y * 100 - 3} color={f.kind === "gem" ? "#5dffc0" : f.kind === "gold" ? "#ffd34d" : "#ff7a4e"} count={f.kind === "gem" ? 12 : 18} spread={f.kind === "gem" ? 70 : 104} />
                </>
              )}
              <FloatText x={laneX(f.lane)} y={CATCH_Y * 100 - 14} text={f.text} tone={f.kind === "gold" ? "gold" : f.kind === "gem" ? "good" : "bad"} />
              {f.kind === "crash" && <span className={s.flash} aria-hidden />}
            </Fragment>
          ))}
          {over && (
            <div className={a.banner}>
              <b>{over === "time" ? "Time!" : "Out of lives"}</b>
              <small>{caughtN} gems caught</small>
            </div>
          )}
        </div>
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        Tap a lane to move there.<span className={k.keys}> On a keyboard: 1 2 3 or ← →.</span>
      </p>
    </div>
  );
}
