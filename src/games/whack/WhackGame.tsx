"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Lives, Sparks } from "@/games/kit/ReactionFx";
import { GemArt } from "@/games/kit/reaction-gems";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { createPops, DURATION_MS, HOLES, type Kind, LIVES, type Pop, scoreWhack, type Whack } from "./logic";
import s from "./Whack.module.css";

const KEYS = ["q", "w", "e", "a", "s", "d", "z", "x", "c"];
const PAD = ["7", "8", "9", "4", "5", "6", "1", "2", "3"];
const SPARK: Record<Kind, string> = { gem: "#3ee6a8", gold: "#ffd34d", bomb: "#ff5a3c" };

interface Fx {
  id: number;
  hole: number;
  kind: Kind | "miss";
  text: string;
}

const center = (hole: number) => ({ x: ((hole % 3) + 0.5) * (100 / 3), y: (Math.floor(hole / 3) + 0.42) * (100 / 3) });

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
  const [shake, setShake] = useState(0);
  const [over, setOver] = useState<null | "time" | "lives">(null);
  const overRef = useRef(false);
  const start = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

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
            addFx({ hole: h, kind: "miss", text: "missed" });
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
        setShake((n) => n + 1);
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
          gridRef.current?.animate(
            [{ transform: "translate(0,0)" }, { transform: "translate(-9px,4px)" }, { transform: "translate(8px,-5px)" }, { transform: "translate(-5px,2px)" }, { transform: "translate(0,0)" }],
            { duration: 360, easing: "ease-out" },
          );
        addFx({ hole: h, kind: "bomb", text: "BOOM" });
        sfx.thud();
        if (livesRef.current <= 0) end("lives");
        return;
      }
      const w = scoreWhack(p.kind, "hit", performance.now() - (shownAt.current[p.index] ?? 0), streak.current);
      streak.current += 1;
      record(w);
      addFx({ hole: h, kind: p.kind, text: `+${w.points}` });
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
        prompt={<ComboChip streak={st} multiplier={comboMultiplier(st)} />}
        score={sumPoints(results)}
        timer={over ? null : { key: "whack", ms: DURATION_MS, tone: "accent" }}
      />
      <div className={s.status}>
        <Lives left={lives} total={LIVES} />
        <span className={s.legend}>
          <span className={s.legendGem}>Tap gems</span>
          <span className={s.legendBomb}>Never bombs</span>
        </span>
      </div>
      <div className={s.board} data-testid="whack-board" data-over={over ?? undefined}>
        <div className={s.grid} ref={gridRef}>
          {up.map((p, h) => (
            <button
              key={h}
              type="button"
              className={s.slot}
              data-hole={h}
              data-kind={p?.kind ?? "empty"}
              aria-label={`Hole ${h + 1}`}
              onPointerDown={(e) => {
                e.preventDefault();
                whack(h);
              }}
              disabled={!!over}
            >
              <span className={s.mouth} />
              <span className={s.clip}>
                {p && (
                  <span key={p.index} className={s.item} data-kind={p.kind} style={{ animationDuration: `${p.lifeMs}ms` }}>
                    <GemArt kind={p.kind} />
                  </span>
                )}
              </span>
              <span className={s.lip} />
              <span className={s.key}>{KEYS[h]!.toUpperCase()}</span>
            </button>
          ))}
        </div>
        {fx.map((f) => {
          const c = center(f.hole);
          return (
            <Fragment key={f.id}>
              {f.kind !== "miss" && <Sparks x={c.x} y={c.y} color={SPARK[f.kind]} count={f.kind === "gem" ? 10 : 16} spread={f.kind === "gem" ? 54 : 80} />}
              <FloatText x={c.x} y={c.y - 8} text={f.text} tone={f.kind === "gold" ? "gold" : f.kind === "gem" ? "good" : "bad"} />
            </Fragment>
          );
        })}
        {shake > 0 && <span key={`flash${shake}`} className={s.flash} aria-hidden />}
        {over && (
          <div className={s.banner}>
            {over === "time" ? "Time!" : "Out of lives"}
            <small>
              {hits} gems · {results.filter((r) => r.outcome === "bomb").length} bombs
            </small>
          </div>
        )}
      </div>
      <p className={s.hint}>Gold gems vanish fastest. On a keyboard: Q W E / A S D / Z X C.</p>
    </div>
  );
}
