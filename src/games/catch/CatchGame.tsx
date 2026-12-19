"use client";

import { type CSSProperties, Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Lives, Sparks } from "@/games/kit/ReactionFx";
import { GemArt } from "@/games/kit/reaction-gems";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Catch, CATCH_Y, createDrops, type Drop, DURATION_MS, LANES, LIVES, scoreDrop } from "./logic";
import s from "./Catch.module.css";

/** Drops keep falling past the catcher line to the bottom; the animation spans this much of the field. */
const TOP = -0.1;
const SPAN = 1.22;
const KEYS: Record<string, number> = { "1": 0, "2": 1, "3": 2, a: 0, s: 1, d: 2 };
const laneX = (lane: number) => ((lane + 0.5) / LANES) * 100;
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
  const [bump, setBump] = useState(0);
  const [over, setOver] = useState<null | "time" | "lives">(null);
  const overRef = useRef(false);
  const start = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);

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
                  [{ transform: "translate(0,0)" }, { transform: "translate(-8px,3px)" }, { transform: "translate(7px,-4px)" }, { transform: "translate(-4px,2px)" }, { transform: "translate(0,0)" }],
                  { duration: 340, easing: "ease-out" },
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
            setBump((b) => b + 1);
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
        prompt={<ComboChip streak={st} multiplier={comboMultiplier(st)} />}
        score={sumPoints(catches)}
        timer={over ? null : { key: "catch", ms: DURATION_MS, tone: "accent" }}
      />
      <div className={s.status}>
        <Lives left={lives} total={LIVES} />
        <span className={s.legend}>
          <span className={s.legendGem}>Catch gems</span>
          <span className={s.legendRock}>Dodge rocks</span>
        </span>
      </div>
      <div className={s.field} ref={fieldRef} data-testid="catch-field" data-lane={lane} data-over={over ?? undefined}>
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
            <span className={s.key}>{i + 1}</span>
          </button>
        ))}
        <span className={s.line} style={{ top: `${CATCH_Y * 100}%` }} aria-hidden />
        {live.map(({ drop: d, state, lag }) => (
          <span
            key={d.index}
            className={s.dropTrack}
            data-kind={d.kind}
            data-lane={d.lane}
            data-arrive={d.arriveMs}
            data-state={state}
            style={
              {
                "--top": `${TOP * 100}%`,
                "--end": `${(TOP + SPAN) * 100}%`,
                left: `${laneX(d.lane)}%`,
                animationDuration: `${fullMs(d)}ms`,
                animationDelay: `${-lag}ms`,
              } as CSSProperties
            }
          >
            <span className={s.drop}>
              <GemArt kind={d.kind} />
            </span>
          </span>
        ))}
        <span className={s.catcher} style={{ left: `${laneX(lane)}%`, top: `${CATCH_Y * 100}%` }} aria-hidden>
          <span className={s.bowl} key={bump} data-bump={bump > 0 || undefined} />
        </span>
        {fx.map((f) => (
          <Fragment key={f.id}>
            {(f.kind === "gem" || f.kind === "gold" || f.kind === "crash") && (
              <Sparks x={laneX(f.lane)} y={CATCH_Y * 100} color={f.kind === "gem" ? "#3ee6a8" : f.kind === "gold" ? "#ffd34d" : "#ff5a3c"} count={f.kind === "gem" ? 10 : 16} spread={f.kind === "gem" ? 56 : 84} />
            )}
            <FloatText x={laneX(f.lane)} y={CATCH_Y * 100 - 12} text={f.text} tone={f.kind === "gold" ? "gold" : f.kind === "gem" ? "good" : "bad"} />
            {f.kind === "crash" && <span className={s.flash} aria-hidden />}
          </Fragment>
        ))}
        {over && (
          <div className={s.banner}>
            {over === "time" ? "Time!" : "Out of lives"}
            <small>{caughtN} gems caught</small>
          </div>
        )}
      </div>
      <p className={s.hint}>Tap a lane to move there. On a keyboard: 1 2 3 or ← →.</p>
    </div>
  );
}
