"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import a from "@/games/kit/ArcadeField.module.css";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Block, createStrikes, type Dir, DIRS, EARLY_MS, GOOD_MS, gradeOf, kept, launchOf, REAL_STRIKES, reachAt, scoreBlock, type Strike } from "./logic";
import { Courtyard, Towers } from "./Courtyard";
import s from "./Parry.module.css";

const KEY_DIR: Record<string, Dir> = { arrowup: "up", w: "up", arrowright: "right", d: "right", arrowdown: "down", s: "down", arrowleft: "left", a: "left" };
const VEC: Record<Dir, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const TURN: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 };
/** How far a blade's point is from the centre, in % of the square: waiting at the edge, and on the shield's ring. */
const EDGE = 40;
const RING = 17;
/** A quarter of the ring, less a gap at each end. */
const ARC = (radius: number) => {
  const half = Math.PI / 5;
  const dx = radius * Math.sin(half);
  const y = 50 - radius * Math.cos(half);
  return `M${(50 - dx).toFixed(2)},${y.toFixed(2)} A${radius},${radius} 0 0 1 ${(50 + dx).toFixed(2)},${y.toFixed(2)}`;
};
const STAR = Array.from({ length: 16 }, (_, i) => {
  const angle = ((i * 22.5 + 10) * Math.PI) / 180;
  const reach = i % 2 ? 2 : 6.4 + (i % 4) * 2;
  return `${(Math.cos(angle) * reach).toFixed(1)},${(Math.sin(angle) * reach).toFixed(1)}`;
}).join(" ");
const LABEL: Partial<Record<Block["grade"], string>> = { perfect: "Perfect", great: "Great", good: "Good", early: "Too early", late: "Too late", feinted: "Feinted!", whiff: "Nothing there" };

interface Fx {
  id: number;
  dir: Dir;
  grade: Block["grade"] | "dodged";
  text: string;
}

/** A sword pointing down, its point at the bottom of the picture. */
function Sword() {
  return (
    <svg viewBox="-20 -146 40 146" aria-hidden>
      <rect x="-5" y="-144" width="10" height="28" rx="4.5" fill="#8a63f5" stroke="#dccdff" strokeWidth="1.6" />
      <path d="M0,0 L-11,-34 L-8,-114 H0Z" fill="#fff" />
      <path d="M0,0 L11,-34 L8,-114 H0Z" fill="#a9c4f2" />
      <path d="M0,-12 V-112" stroke="#6f94d6" strokeWidth="1.6" />
      <rect x="-18" y="-120" width="36" height="10" rx="5" fill="#ffc02e" stroke="#fff0b4" strokeWidth="1.6" />
    </svg>
  );
}

const at = (dir: Dir, r: number) => ({ x: 50 + VEC[dir][0] * r, y: 50 + VEC[dir][1] * r });

export function ParryGame({ seed, onFinish }: GameViewProps) {
  const strikes = useMemo(() => createStrikes(seed), [seed]);
  const [active, setActive] = useState<Strike[]>([]);
  const activeRef = useRef<Strike[]>([]);
  const [results, setResults] = useState<Block[]>([]);
  const resultsRef = useRef<Block[]>([]);
  const [done, setDone] = useState(0);
  const doneRef = useRef(0);
  const [fx, setFx] = useState<Fx[]>([]);
  const fxId = useRef(0);
  const [guard, setGuard] = useState<{ dir: Dir; id: number; ok: boolean } | null>(null);
  const [hurt, setHurt] = useState(0);
  const [over, setOver] = useState(false);
  const overRef = useRef(false);
  const start = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const arenaRef = useRef<HTMLDivElement>(null);
  const bladeRefs = useRef(new Map<number, HTMLElement>());

  const record = useCallback((b: Block) => {
    resultsRef.current = [...resultsRef.current, b];
    setResults(resultsRef.current);
  }, []);
  const addFx = useCallback((f: Omit<Fx, "id">) => {
    const id = ++fxId.current;
    setFx((list) => [...list.slice(-6), { ...f, id }]);
  }, []);
  const remove = useCallback((st: Strike) => {
    activeRef.current = activeRef.current.filter((x) => x !== st);
    setActive(activeRef.current);
    if (!st.feint) {
      doneRef.current += 1;
      setDone(doneRef.current);
      if (doneRef.current >= REAL_STRIKES) {
        overRef.current = true;
        setOver(true);
      }
    }
  }, []);
  const streak = () => streakOf(resultsRef.current, kept);
  const takeHit = useCallback(() => {
    setHurt((n) => n + 1);
    sfx.thud();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      arenaRef.current?.animate([{ transform: "translate(0,0)" }, { transform: "translate(-9px,4px)" }, { transform: "translate(7px,-5px)" }, { transform: "translate(-3px,2px)" }, { transform: "translate(0,0)" }], { duration: 340, easing: "ease-out" });
  }, []);

  // The clock: blades appear, fly and land by elapsed time.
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
      while (next < strikes.length && strikes[next]!.spawnMs <= el) {
        activeRef.current = [...activeRef.current, strikes[next++]!];
        changed = true;
      }
      if (changed) setActive(activeRef.current);
      for (const st of activeRef.current) {
        if (!st.feint && el > st.impactMs + GOOD_MS) {
          record(scoreBlock("late", null, 0));
          addFx({ dir: st.dir, grade: "late", text: "Hit!" });
          takeHit();
          remove(st);
          continue;
        }
        if (st.feint && el > st.retreatMs + 280) {
          addFx({ dir: st.dir, grade: "dodged", text: "Dodged" });
          remove(st);
          continue;
        }
        const node = bladeRefs.current.get(st.index);
        if (!node) continue;
        const r = RING + reachAt(st, el) * (EDGE - RING);
        const p = at(st.dir, r);
        node.style.setProperty("--x", p.x.toFixed(2));
        node.style.setProperty("--y", p.y.toFixed(2));
        const phase = el < launchOf(st) ? "windup" : st.feint && el >= st.retreatMs ? "retreat" : "fly";
        if (node.dataset.phase !== phase) node.dataset.phase = phase;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [strikes, record, addFx, remove, takeHit]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = resultsRef.current;
      onFinish({ perfect: all.every(kept), score: sumPoints(all), rounds: compactRounds(all), durationMs: Math.round(performance.now() - start.current) });
    }, 1100);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const block = useCallback(
    (dir: Dir) => {
      if (overRef.current || !start.current) return;
      const el = performance.now() - start.current;
      setGuard({ dir, id: ++fxId.current, ok: false });
      const mine = activeRef.current.filter((x) => x.dir === dir && el >= x.spawnMs);
      const real = mine.filter((x) => !x.feint).sort((a, b) => a.impactMs - b.impactMs)[0];
      if (real && real.impactMs - el <= EARLY_MS) {
        const off = el - real.impactMs;
        const grade = gradeOf(off);
        const res = scoreBlock(grade, off, streak());
        record(res);
        remove(real);
        if (res.points > 0) {
          setGuard({ dir, id: fxId.current, ok: true });
          addFx({ dir, grade, text: `${LABEL[grade]} +${res.points}` });
          if (grade === "perfect") sfx.coin();
          else sfx.hit(Math.min(5, streak()));
        } else {
          addFx({ dir, grade, text: LABEL[grade]! });
          takeHit();
        }
        return;
      }
      const feint = mine.find((x) => x.feint && el >= launchOf(x));
      if (feint) {
        record(scoreBlock("feinted", null, 0));
        remove(feint);
        addFx({ dir, grade: "feinted", text: "Feinted!" });
        sfx.wrong();
        return;
      }
      // Swinging at thin air breaks the combo, so mashing never pays.
      record(scoreBlock("whiff", null, 0));
      sfx.tap();
    },
    [record, remove, addFx, takeHit],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const dir = KEY_DIR[e.key.toLowerCase()];
      if (!dir) return;
      e.preventDefault();
      block(dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [block]);

  const st = streakOf(results, kept);
  const last = results[results.length - 1];

  const blocked = results.filter(kept).length;

  return (
    <div className={s.game} ref={rootRef} data-testid="parry">
      <GameHud round={Math.min(REAL_STRIKES, done + 1)} rounds={REAL_STRIKES} label="Blade" prompt={st > 1 ? <ComboChip streak={st} multiplier={comboMultiplier(st)} /> : "Block at the ring"} score={sumPoints(results)} />
      <div className={s.room}>
        <div className={`${k.stage} ${s.arena}`} ref={arenaRef} data-testid="parry-arena" data-over={over || undefined} data-last={last?.grade}>
          <div className={s.square}>
            <Courtyard />
            <svg className={s.floor} viewBox="0 0 100 100" aria-hidden>
              <defs>
                <linearGradient id="parry-beam" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#a9d0ff" stopOpacity="0.95" />
                  <stop offset="0.5" stopColor="#8fc4ff" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#8fc4ff" stopOpacity="0.1" />
                </linearGradient>
                {/* Over a flat light disc: a light stop in a gradient turns black on phones that force dark pages. */}
                <linearGradient id="parry-rim" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#c3aaff" stopOpacity="0" />
                  <stop offset="0.4" stopColor="#c3aaff" />
                  <stop offset="1" stopColor="#7a4cf0" />
                </linearGradient>
                <radialGradient id="parry-disc" cx="38%" cy="28%" r="85%">
                  <stop offset="0" stopColor="#9b86ff" />
                  <stop offset="0.6" stopColor="#5b3fe0" />
                  <stop offset="1" stopColor="#3d22b0" />
                </radialGradient>
                <radialGradient id="parry-halo">
                  <stop offset="0" stopColor="#ffc94f" />
                  <stop offset="0.36" stopColor="#ff8a4a" stopOpacity="0.8" />
                  <stop offset="0.62" stopColor="#ee4bb2" stopOpacity="0.5" />
                  <stop offset="1" stopColor="#c04bff" stopOpacity="0" />
                </radialGradient>
              </defs>
              {DIRS.map((d) => (
                <path key={d} d="M46.4,36 H53.6 L60,-70 H40Z" transform={`rotate(${TURN[d]} 50 50)`} className={s.beam} data-busy={active.some((x) => x.dir === d) || undefined} />
              ))}
              <circle cx="50" cy="50" r="30" className={s.guide} />
              <ellipse cx="50" cy="52.4" rx="17.6" ry="17.2" className={s.shade} />
              <circle cx="50" cy="50" r="15.6" fill="#fbf7ff" />
              <circle cx="50" cy="50" r="15.6" fill="url(#parry-rim)" />
              <circle cx="50" cy="50" r="13.4" fill="url(#parry-disc)" />
              <circle cx="50" cy="50" r="11.4" className={s.inner} />
              <path d={ARC(15.4)} className={s.shine} transform="rotate(-34 50 50)" />
              <g key={`core${hurt}`} className={s.core} data-hurt={hurt > 0 || undefined}>
                <g transform="translate(50 49.6) scale(0.86)">
                  <path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill="#a47cff" />
                  <path d="M-5,-10 L5,-10 L3,-4 L-3,-4Z" fill="#fff" />
                  <path d="M-10,-4 L-5,-10 L-3,-4Z" fill="#ddcdff" />
                  <path d="M-3,-4 L3,-4 L0,12Z" fill="#cdb6ff" />
                  <path d="M3,-4 L10,-4 L0,12Z" fill="#7a45f2" />
                  <path d="M-10,-4 L-5,-10 L5,-10 L10,-4 L0,12Z" fill="none" stroke="#fff" strokeWidth="0.5" strokeLinejoin="round" />
                </g>
              </g>
              {DIRS.map((d) => (
                <path key={d} d={ARC(RING)} transform={`rotate(${TURN[d]} 50 50)`} className={s.plate} />
              ))}
              {guard && (
                <g key={guard.id} transform={`rotate(${TURN[guard.dir]} 50 50)`} className={s.guard} data-ok={guard.ok || undefined}>
                  <path d={ARC(RING)} />
                  <path d={ARC(RING)} />
                </g>
              )}
            </svg>
            {active.map((x) => (
              <span
                key={x.index}
                ref={(el) => {
                  if (el) bladeRefs.current.set(x.index, el);
                  else bladeRefs.current.delete(x.index);
                }}
                className={s.blade}
                data-testid="parry-blade"
                data-dir={x.dir}
                data-feint={x.feint ? "1" : "0"}
                data-impact-at={(start.current + x.impactMs).toFixed(1)}
                data-phase="windup"
                style={{ "--x": at(x.dir, EDGE).x, "--y": at(x.dir, EDGE).y, "--turn": `${TURN[x.dir]}deg` } as CSSProperties}
                aria-hidden
              >
                <span className={s.trail} />
                <Sword />
                <span className={s.charge} style={{ animationDuration: `${x.windupMs}ms` }} />
              </span>
            ))}
            {fx.map((f) => {
              const p = at(f.dir, RING);
              const good = f.grade === "perfect" || f.grade === "great" || f.grade === "good";
              const landed = f.grade === "late" || f.grade === "early";
              return (
                <span key={f.id} className={s.fx}>
                  {(good || landed) && (
                    <span className={s.knock} data-landed={landed || undefined} style={{ "--x": p.x, "--y": p.y, "--turn": `${TURN[f.dir]}deg` } as CSSProperties}>
                      <Sword />
                    </span>
                  )}
                  {good && (
                    <svg viewBox="-12 -12 24 24" className={s.star} data-best={f.grade === "perfect" || undefined} style={{ left: `${p.x}%`, top: `${p.y}%` }} aria-hidden>
                      <circle r="12" fill="url(#parry-halo)" />
                      <polygon points={STAR} fill="#fff" />
                    </svg>
                  )}
                  {good && <Sparks x={p.x} y={p.y} color={f.grade === "perfect" ? "#ffcb3d" : "#a9d2ff"} count={f.grade === "perfect" ? 18 : 11} spread={f.grade === "perfect" ? 112 : 74} />}
                  <FloatText x={Math.max(31, Math.min(69, p.x + VEC[f.dir][0] * 14))} y={p.y + VEC[f.dir][1] * 12 - (VEC[f.dir][0] ? 7 : 0)} text={f.text} tone={f.grade === "perfect" ? "gold" : good || f.grade === "dodged" ? "good" : "bad"} />
                </span>
              );
            })}
          </div>
          <Towers side="west" />
          <Towers side="east" />
          {DIRS.map((d) => (
            <button
              key={d}
              type="button"
              className={s.zone}
              data-zone={d}
              data-busy={active.some((x) => x.dir === d) || undefined}
              data-testid={`parry-${d}`}
              aria-label={`Block ${d}`}
              disabled={over}
              onPointerDown={(e) => {
                e.preventDefault();
                block(d);
              }}
            >
              <svg viewBox="-12 -12 24 24" className={s.way} aria-hidden>
                <path d="M-6.5,3.4 L0,-3.4 L6.5,3.4" transform={`rotate(${TURN[d]})`} />
              </svg>
            </button>
          ))}
          {hurt > 0 && <span key={`flash${hurt}`} className={s.flash} aria-hidden />}
          <span className={s.heat} data-on={st >= 5 || undefined} aria-hidden />
          {over && (
            <div className={a.banner}>
              <b>{blocked === results.length ? "Untouchable" : "Done"}</b>
              <small>
                {blocked} of {REAL_STRIKES} blocked
              </small>
            </div>
          )}
        </div>
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        Tap the side it comes from. Some blades only pretend.<span className={k.keys}> On a keyboard: the arrow keys or W A S D.</span>
      </p>
    </div>
  );
}
