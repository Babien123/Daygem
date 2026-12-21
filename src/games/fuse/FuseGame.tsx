"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Lives, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import s from "./Fuse.module.css";
import { type Bomb, createBombs, type Cut, DURATION_MS, LIVES, scoreCut, SLOTS } from "./logic";

const KEYS = ["q", "w", "a", "s"];
const ALT_KEYS = ["1", "2", "3", "4"];
const R = 40;
const C = 2 * Math.PI * R;

interface Fx {
  id: number;
  slot: number;
  kind: "cut" | "gold" | "dud" | "blown";
  text: string;
}

const centre = (slot: number) => ({ x: ((slot % 2) + 0.5) * 50, y: (Math.floor(slot / 2) + 0.5) * 50 });

export function FuseGame({ seed, onFinish }: GameViewProps) {
  const bombs = useMemo(() => createBombs(seed), [seed]);
  const [live, setLive] = useState<(Bomb | null)[]>(() => Array(SLOTS).fill(null));
  const liveRef = useRef<(Bomb | null)[]>(Array(SLOTS).fill(null));
  const litAt = useRef<number[]>(Array(SLOTS).fill(0));
  const [results, setResults] = useState<Cut[]>([]);
  const resultsRef = useRef<Cut[]>([]);
  const streak = useRef(0);
  const [lives, setLives] = useState(LIVES);
  const livesRef = useRef(LIVES);
  const [fx, setFx] = useState<Fx[]>([]);
  const fxId = useRef(0);
  const [blasts, setBlasts] = useState(0);
  const [over, setOver] = useState<null | "time" | "lives">(null);
  const overRef = useRef(false);
  const start = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const ropeRefs = useRef<(SVGCircleElement | null)[]>([]);
  const sparkRefs = useRef<(SVGGElement | null)[]>([]);

  const addFx = useCallback((f: Omit<Fx, "id">) => {
    const id = ++fxId.current;
    setFx((list) => [...list.slice(-7), { ...f, id }]);
  }, []);

  const end = useCallback((why: "time" | "lives") => {
    if (overRef.current) return;
    overRef.current = true;
    liveRef.current = Array(SLOTS).fill(null);
    setLive(liveRef.current);
    setOver(why);
    sfx.timeUp();
  }, []);

  /** Settle the bomb in `slot`: a tap at `now`, or null when its fuse ran out. */
  const settle = useCallback(
    (slot: number, now: number | null) => {
      const b = liveRef.current[slot];
      if (!b || overRef.current) return;
      const res = scoreCut(b, now === null ? null : now - litAt.current[slot]!, streak.current);
      liveRef.current[slot] = null;
      setLive([...liveRef.current]);
      resultsRef.current = [...resultsRef.current, res];
      setResults(resultsRef.current);
      if (res.outcome === "cut") {
        streak.current += 1;
        addFx({ slot, kind: b.gold ? "gold" : "cut", text: `+${res.points}` });
        if (b.gold) sfx.coin();
        else sfx.hit(Math.min(5, streak.current - 1));
        return;
      }
      streak.current = 0;
      if (res.outcome === "dud") {
        addFx({ slot, kind: "dud", text: "Too early" });
        sfx.back();
        return;
      }
      addFx({ slot, kind: "blown", text: "BOOM" });
      setBlasts((n) => n + 1);
      sfx.thud();
      livesRef.current -= 1;
      setLives(livesRef.current);
      if (livesRef.current <= 0) end("lives");
    },
    [addFx, end],
  );

  // The clock: light bombs on schedule, burn every fuse by elapsed time, blow the ones that run out.
  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    start.current = performance.now();
    let next = 0;
    let raf = 0;
    const tick = () => {
      if (overRef.current) return;
      const now = performance.now();
      const el = Math.max(0, now - start.current);
      let lit = false;
      while (next < bombs.length && bombs[next]!.atMs <= el) {
        const b = bombs[next++]!;
        if (liveRef.current[b.slot]) continue;
        liveRef.current[b.slot] = b;
        litAt.current[b.slot] = now;
        lit = true;
      }
      if (lit) {
        setLive([...liveRef.current]);
        sfx.tap();
      }
      for (let slot = 0; slot < SLOTS; slot++) {
        const b = liveRef.current[slot];
        const btn = btnRefs.current[slot];
        if (!b) {
          if (btn && btn.dataset.zone !== "0") btn.dataset.zone = "0";
          continue;
        }
        const burnt = Math.max(0, now - litAt.current[slot]!);
        if (burnt >= b.burnMs) {
          settle(slot, null);
          continue;
        }
        const left = 1 - burnt / b.burnMs;
        ropeRefs.current[slot]?.setAttribute("stroke-dasharray", `${(left * C).toFixed(2)} ${C.toFixed(2)}`);
        const a = (-90 + left * 360) * (Math.PI / 180);
        sparkRefs.current[slot]?.setAttribute("transform", `translate(${(50 + R * Math.cos(a)).toFixed(2)} ${(50 + R * Math.sin(a)).toFixed(2)})`);
        if (btn) {
          const zone = burnt >= b.burnMs - b.windowMs ? "1" : "0";
          if (btn.dataset.zone !== zone) btn.dataset.zone = zone;
        }
      }
      if (el >= DURATION_MS) return end("time");
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [bombs, settle, end]);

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

  const tap = useCallback(
    (slot: number) => {
      if (overRef.current) return;
      if (!liveRef.current[slot]) return void sfx.tap();
      settle(slot, performance.now());
    },
    [settle],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      let slot = KEYS.indexOf(e.key.toLowerCase());
      if (slot < 0) slot = ALT_KEYS.indexOf(e.key);
      if (slot < 0) return;
      e.preventDefault();
      tap(slot);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [tap]);

  const cut = results.filter((r) => r.outcome === "cut").length;
  const st = streak.current;

  return (
    <div className={s.game} ref={rootRef} data-testid="fuse">
      <GameHud round={cut} label="Defused" prompt={<ComboChip streak={st} multiplier={comboMultiplier(st)} />} score={sumPoints(results)} timer={over ? null : { key: "fuse", ms: DURATION_MS, tone: "accent" }} />
      <div className={s.status}>
        <Lives left={lives} total={LIVES} />
        <span className={s.legend}>
          Cut in the <b>green</b>, as late as you dare
        </span>
      </div>
      <div className={s.board} data-testid="fuse-board" data-over={over ?? undefined}>
        <div className={s.grid}>
          {live.map((b, slot) => {
            const lit = b ? litAt.current[slot]! : 0;
            return (
              <button
                key={slot}
                ref={(el) => {
                  btnRefs.current[slot] = el;
                }}
                type="button"
                className={s.slot}
                data-slot={slot}
                data-state={b ? (b.gold ? "gold" : "live") : "empty"}
                data-zone="0"
                data-zone-at={b ? (lit + b.burnMs - b.windowMs).toFixed(1) : undefined}
                data-ends-at={b ? (lit + b.burnMs).toFixed(1) : undefined}
                aria-label={`Bomb ${slot + 1}`}
                disabled={!!over}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap(slot);
                }}
              >
                <svg viewBox="0 0 100 100" className={s.art} aria-hidden>
                  <circle cx="50" cy="50" r={R} className={s.track} />
                  {b && (
                    <g key={b.index}>
                      <circle cx="50" cy="50" r={R} className={s.zone} strokeDasharray={`${((b.windowMs / b.burnMs) * C).toFixed(2)} ${C.toFixed(2)}`} transform="rotate(-90 50 50)" />
                      <line x1="50" y1={50 - R - 7} x2="50" y2={50 - R + 7} className={s.endMark} />
                      <circle
                        ref={(el) => {
                          ropeRefs.current[slot] = el;
                        }}
                        cx="50"
                        cy="50"
                        r={R}
                        className={s.rope}
                        strokeDasharray={`${C.toFixed(2)} ${C.toFixed(2)}`}
                        transform="rotate(-90 50 50)"
                      />
                      <g
                        ref={(el) => {
                          sparkRefs.current[slot] = el;
                        }}
                        transform={`translate(50 ${50 - R})`}
                      >
                        <circle r="7" className={s.sparkGlow} />
                        <circle r="3.6" className={s.sparkCore} />
                      </g>
                      <g className={s.bomb}>
                        <circle cx="50" cy="54" r="19" className={s.shell} />
                        <rect x="45" y="31" width="10" height="7" rx="2" className={s.cap} />
                        <ellipse cx="43" cy="47" rx="5.5" ry="3.5" className={s.shine} transform="rotate(-32 43 47)" />
                      </g>
                    </g>
                  )}
                </svg>
                <span className={s.key}>{KEYS[slot]!.toUpperCase()}</span>
              </button>
            );
          })}
        </div>
        {fx.map((f) => {
          const c = centre(f.slot);
          return (
            <span key={f.id} className={s.fx} data-kind={f.kind}>
              {(f.kind === "cut" || f.kind === "gold") && <Sparks x={c.x} y={c.y} color={f.kind === "gold" ? "#ffd34d" : "#3ee6a8"} count={f.kind === "gold" ? 16 : 10} spread={f.kind === "gold" ? 80 : 56} />}
              {f.kind === "blown" && <Sparks x={c.x} y={c.y} color="#ff5a3c" count={14} spread={90} />}
              <FloatText x={c.x} y={c.y - 4} text={f.text} tone={f.kind === "gold" ? "gold" : f.kind === "cut" ? "good" : "bad"} />
            </span>
          );
        })}
        {blasts > 0 && <span key={`flash${blasts}`} className={s.flash} aria-hidden />}
        {over && (
          <div className={s.banner}>
            {over === "time" ? "Time!" : "Out of lives"}
            <small>
              {cut} defused · {results.filter((r) => r.outcome === "blown").length} blown
            </small>
          </div>
        )}
      </div>
      <p className={s.hint}>Each fuse burns at its own speed. On a keyboard: Q W / A S.</p>
    </div>
  );
}
