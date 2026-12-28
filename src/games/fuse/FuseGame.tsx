"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import a from "@/games/kit/ArcadeField.module.css";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Fireworks } from "./Fireworks";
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

/** The burning end: a star with long and short points. */
const FLARE = Array.from({ length: 16 }, (_, i) => {
  const at = ((i * 22.5 + 6) * Math.PI) / 180;
  const reach = i % 2 ? 2.9 : 7.6 + (i % 4) * 1.5;
  return `${(Math.cos(at) * reach).toFixed(1)},${(Math.sin(at) * reach).toFixed(1)}`;
}).join(" ");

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
  const ropeRefs = useRef<(SVGGElement | null)[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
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
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        boardRef.current?.animate(
          [{ transform: "translate(0,0)" }, { transform: "translate(-12px,6px) rotate(-0.8deg)" }, { transform: "translate(11px,-7px) rotate(0.7deg)" }, { transform: "translate(-6px,3px)" }, { transform: "translate(0,0)" }],
          { duration: 400, easing: "ease-out" },
        );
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
        const at = (-90 + left * 360) * (Math.PI / 180);
        sparkRefs.current[slot]?.setAttribute("transform", `translate(${(50 + R * Math.cos(at)).toFixed(2)} ${(50 + R * Math.sin(at)).toFixed(2)})`);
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
      <GameHud
        round={cut}
        label="Defused"
        prompt={
          st > 1 ? (
            <ComboChip streak={st} multiplier={comboMultiplier(st)} />
          ) : (
            <>
              Cut in the <b className={s.green}>green</b>, late as you dare
            </>
          )
        }
        score={sumPoints(results)}
        timer={over ? null : { key: "fuse", ms: DURATION_MS, tone: "accent" }}
        lives={{ left: lives, total: LIVES }}
      />
      <div className={`${k.stage} ${s.room}`}>
        <Fireworks />
        <div className={`${k.stage} ${s.board}`} ref={boardRef} data-testid="fuse-board" data-over={over ?? undefined}>
          <svg width="0" height="0" className={s.paints} aria-hidden>
            <defs>
              <radialGradient id="fuse-shell" cx="34%" cy="26%" r="84%">
                <stop offset="0" stopColor="#c3c8ff" />
                <stop offset="0.32" stopColor="#6a63ee" />
                <stop offset="1" stopColor="#2a1d95" />
              </radialGradient>
              <radialGradient id="fuse-shell-gold" cx="34%" cy="26%" r="84%">
                <stop offset="0" stopColor="#fff8cf" />
                <stop offset="0.36" stopColor="#ffc933" />
                <stop offset="1" stopColor="#cf6f06" />
              </radialGradient>
              <linearGradient id="fuse-zone" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#b9ffd9" />
                <stop offset="1" stopColor="#1fd68c" />
              </linearGradient>
              <radialGradient id="fuse-heat">
                <stop offset="0" stopColor="#ffd36b" />
                <stop offset="0.45" stopColor="#ff8a2c" stopOpacity="0.6" />
                <stop offset="1" stopColor="#ff7a2c" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>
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
                  <span className={s.glow} />
                  <svg viewBox="0 0 100 100" className={s.art} aria-hidden>
                    <circle cx="50" cy="50" r={R} className={s.track} />
                    {!b && (
                      <g className={s.socket}>
                        <circle cx="50" cy="52" r="20" />
                        <circle cx="50" cy="52" r="11" />
                      </g>
                    )}
                    {b && (
                      <g key={b.index}>
                        <circle cx="50" cy="50" r={R} className={s.zone} strokeDasharray={`${((b.windowMs / b.burnMs) * C).toFixed(2)} ${C.toFixed(2)}`} transform="rotate(-90 50 50)" />
                        <g className={s.bomb}>
                          <path d="M50,30 Q50.5,19 50,12" className={s.lead} />
                          <circle cx="50" cy="54" r="23" className={s.shell} />
                          <rect x="42.5" y="27.5" width="15" height="8.5" rx="2.6" className={s.cap} />
                          <ellipse cx="41" cy="45" rx="7" ry="4" className={s.shine} transform="rotate(-36 41 45)" />
                          <text x="50" y="59.5" textAnchor="middle" className={s.cut}>
                            CUT
                          </text>
                        </g>
                        <g
                          ref={(el) => {
                            ropeRefs.current[slot] = el;
                          }}
                          strokeDasharray={`${C.toFixed(2)} ${C.toFixed(2)}`}
                        >
                          <circle cx="50" cy="50" r={R} className={s.ropeEdge} transform="rotate(-90 50 50)" />
                          <circle cx="50" cy="50" r={R} className={s.rope} transform="rotate(-90 50 50)" />
                        </g>
                        <line x1="50" y1={50 - R - 7.5} x2="50" y2={50 - R + 7.5} className={s.endMark} />
                        <g
                          ref={(el) => {
                            sparkRefs.current[slot] = el;
                          }}
                          transform={`translate(50 ${50 - R})`}
                        >
                          <circle r="17" fill="url(#fuse-heat)" />
                          <polygon points={FLARE} className={s.flare} />
                          <circle r="3.4" fill="#fff" />
                        </g>
                      </g>
                    )}
                  </svg>
                  <span className={`${k.keycap} ${s.key}`}>{KEYS[slot]!.toUpperCase()}</span>
                </button>
              );
            })}
          </div>
          {fx.map((f) => {
            const c = centre(f.slot);
            return (
              <span key={f.id} className={s.fx} data-kind={f.kind}>
                {f.kind === "blown" ? (
                  <span className={s.blast} style={{ left: `${c.x}%`, top: `${c.y}%` }} />
                ) : (
                  <Sparks x={c.x} y={c.y} color={f.kind === "gold" ? "#ffd34d" : f.kind === "cut" ? "#5dffb0" : "#aab2ff"} count={f.kind === "gold" ? 18 : f.kind === "cut" ? 12 : 6} spread={f.kind === "gold" ? 120 : f.kind === "cut" ? 90 : 44} />
                )}
                {f.kind === "blown" && <Sparks x={c.x} y={c.y} color="#ff9a3c" count={18} spread={140} />}
                {f.kind === "blown" ? (
                  <span className={s.boom} style={{ left: `${c.x}%`, top: `${c.y}%` }}>
                    {f.text}
                  </span>
                ) : (
                  <FloatText x={c.x} y={c.y - 4} text={f.text} tone={f.kind === "gold" ? "gold" : f.kind === "cut" ? "good" : "bad"} />
                )}
              </span>
            );
          })}
          {blasts > 0 && <span key={`flash${blasts}`} className={s.flash} aria-hidden />}
          {over && (
            <div className={a.banner}>
              <b>{over === "time" ? "Time!" : "Out of lives"}</b>
              <small>
                {cut} defused · {results.filter((r) => r.outcome === "blown").length} blown
              </small>
            </div>
          )}
        </div>
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        Each fuse burns at its own speed.<span className={k.keys}> On a keyboard: Q W / A S.</span>
      </p>
    </div>
  );
}
