"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Block, createStrikes, type Dir, DIRS, EARLY_MS, GOOD_MS, gradeOf, kept, launchOf, REAL_STRIKES, reachAt, scoreBlock, type Strike } from "./logic";
import s from "./Parry.module.css";

const KEY_DIR: Record<string, Dir> = { arrowup: "up", w: "up", arrowright: "right", d: "right", arrowdown: "down", s: "down", arrowleft: "left", a: "left" };
const VEC: Record<Dir, [number, number]> = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
const ARROW: Record<Dir, string> = { up: "↑", right: "→", down: "↓", left: "←" };
/** Edge and shield ring, in % of the arena from the centre. */
const EDGE = 44;
const RING = 15;
const LABEL: Partial<Record<Block["grade"], string>> = { perfect: "Perfect", great: "Great", good: "Good", early: "Too early", late: "Too late", feinted: "Feinted!", whiff: "Nothing there" };

interface Fx {
  id: number;
  dir: Dir;
  grade: Block["grade"] | "dodged";
  text: string;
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
      arenaRef.current?.animate([{ transform: "translate(0,0)" }, { transform: "translate(-7px,3px)" }, { transform: "translate(6px,-4px)" }, { transform: "translate(0,0)" }], { duration: 300, easing: "ease-out" });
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
        node.style.left = `${p.x}%`;
        node.style.top = `${p.y}%`;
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

  return (
    <div className={s.game} ref={rootRef} data-testid="parry">
      <GameHud round={Math.min(REAL_STRIKES, done + 1)} rounds={REAL_STRIKES} label="Blade" prompt={<ComboChip streak={st} multiplier={comboMultiplier(st)} />} score={sumPoints(results)} timer={null} />
      <div className={s.arena} ref={arenaRef} data-testid="parry-arena" data-over={over || undefined} data-last={last?.grade}>
        <svg className={s.floor} viewBox="0 0 100 100" aria-hidden>
          <circle cx="50" cy="50" r={EDGE} className={s.edge} />
          {DIRS.map((d) => {
            const a = at(d, EDGE);
            const b = at(d, RING);
            return <line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={s.lane} data-busy={active.some((x) => x.dir === d) || undefined} />;
          })}
          <circle cx="50" cy="50" r={RING} className={s.ring} />
          {DIRS.map((d) => {
            const rot = { up: 0, right: 90, down: 180, left: 270 }[d];
            const on = guard?.dir === d;
            return (
              <path
                key={on ? `${d}${guard!.id}` : d}
                d={`M ${50 - RING * Math.sin(Math.PI / 5)} ${50 - RING * Math.cos(Math.PI / 5)} A ${RING} ${RING} 0 0 1 ${50 + RING * Math.sin(Math.PI / 5)} ${50 - RING * Math.cos(Math.PI / 5)}`}
                transform={`rotate(${rot} 50 50)`}
                className={s.plate}
                data-on={on ? (guard!.ok ? "ok" : "swing") : undefined}
              />
            );
          })}
        </svg>
        <span key={`core${hurt}`} className={s.core} data-hurt={hurt > 0 || undefined} aria-hidden>
          <svg viewBox="14 12 72 78">
            <polygon points="22,40 36,22 64,22 78,40 50,86" fill="#8b7cf6" />
            <polygon points="36,22 50,40 64,22" fill="#d6cffd" />
            <polygon points="22,40 50,40 50,86" fill="#5b4bd0" />
            <polygon points="64,22 78,40 50,40" fill="#b3a8fb" />
          </svg>
        </span>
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
            style={{ left: `${at(x.dir, EDGE).x}%`, top: `${at(x.dir, EDGE).y}%`, rotate: `${{ up: 0, right: 90, down: 180, left: 270 }[x.dir]}deg` }}
            aria-hidden
          >
            <span className={s.charge} style={{ animationDuration: `${x.windupMs}ms` }} />
            <svg viewBox="0 0 20 40">
              <polygon points="10,40 18,14 10,0 2,14" className={s.shard} />
              <polygon points="10,40 10,0 2,14" className={s.shardDark} />
            </svg>
          </span>
        ))}
        {fx.map((f) => {
          const p = at(f.dir, RING + 4);
          const good = f.grade === "perfect" || f.grade === "great" || f.grade === "good" || f.grade === "dodged";
          return (
            <span key={f.id} className={s.fx}>
              {good && f.grade !== "dodged" && <Sparks x={p.x} y={p.y} color={f.grade === "perfect" ? "#ffd34d" : "#c9bcff"} count={f.grade === "perfect" ? 14 : 9} spread={f.grade === "perfect" ? 70 : 48} />}
              <FloatText x={Math.max(24, Math.min(76, p.x + VEC[f.dir][0] * 14))} y={p.y + VEC[f.dir][1] * 12 - (VEC[f.dir][0] ? 7 : 0)} text={f.text} tone={f.grade === "perfect" ? "gold" : good ? "good" : "bad"} />
            </span>
          );
        })}
        {DIRS.map((d) => (
          <button
            key={d}
            type="button"
            className={s.zone}
            data-zone={d}
            data-testid={`parry-${d}`}
            aria-label={`Block ${d}`}
            disabled={over}
            onPointerDown={(e) => {
              e.preventDefault();
              block(d);
            }}
          >
            <span className={s.zoneKey}>{ARROW[d]}</span>
          </button>
        ))}
        {hurt > 0 && <span key={`flash${hurt}`} className={s.flash} aria-hidden />}
        {over && <div className={s.banner}>{results.every(kept) ? "Untouchable" : "Done"}</div>}
      </div>
      <p className={s.hint}>Block as it touches the ring. Arrow keys or W A S D, or tap that side.</p>
    </div>
  );
}
