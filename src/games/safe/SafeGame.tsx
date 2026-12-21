"use client";

import { type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Glyph } from "@/games/kit/memory-glyphs";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createSafes, DEG, OPEN_BONUS, opens, scoreStop, type Setting, spinMs, TICKS } from "./logic";
import s from "./Safe.module.css";

type Phase = "intro" | "arm" | "show" | "ready" | "input" | "feedback" | "done";

const mod = (n: number) => ((n % TICKS) + TICKS) % TICKS;
/** The number under the pointer for a dial turned `rot` degrees. */
const valueOf = (rot: number) => mod(Math.round(-rot / DEG));

function Dial({ rot, spinning, ms, marks, glow }: { rot: number; spinning: boolean; ms: number; marks: { t: number; tone: string }[]; glow: boolean }) {
  return (
    <svg viewBox="-110 -110 220 220" className={s.dial} aria-hidden>
      <defs>
        <radialGradient id="safe-knob" cx="0.4" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#4a4656" />
          <stop offset="0.6" stopColor="#25232d" />
          <stop offset="1" stopColor="#16151b" />
        </radialGradient>
        <linearGradient id="safe-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5a5668" />
          <stop offset="1" stopColor="#1c1b22" />
        </linearGradient>
      </defs>
      <circle r="104" fill="url(#safe-rim)" />
      <circle r="99" fill="#131218" />
      <g className={s.face} style={{ transform: `rotate(${rot}deg)`, transitionDuration: spinning ? `${ms}ms` : "0ms" }}>
        <circle r="95" fill="#1d1c24" />
        {Array.from({ length: TICKS }, (_, t) => {
          const major = t % 10 === 0;
          const mid = t % 5 === 0;
          return <line key={t} x1="0" y1={-93} x2="0" y2={major ? -79 : mid ? -83 : -87} stroke={major ? "#e9e6f2" : mid ? "#8f8aa0" : "#5b5768"} strokeWidth={major ? 2.4 : 1.4} strokeLinecap="round" transform={`rotate(${t * DEG})`} />;
        })}
        {[0, 10, 20, 30, 40, 50].map((t) => (
          <text key={t} x="0" y="-62" transform={`rotate(${t * DEG})`} textAnchor="middle" dominantBaseline="middle" className={s.num}>
            {t}
          </text>
        ))}
        {marks.map((m, i) => (
          <circle key={`${m.t}-${i}`} cx="0" cy="-99" r="4.2" className={s.mark} data-tone={m.tone} transform={`rotate(${m.t * DEG})`} />
        ))}
        <circle r="44" fill="url(#safe-knob)" stroke="#0d0c11" strokeWidth="2" />
        {Array.from({ length: 24 }, (_, i) => (
          <line key={i} x1="0" y1="-44" x2="0" y2="-38" stroke="#3a3746" strokeWidth="2" transform={`rotate(${i * 15})`} />
        ))}
        <circle r="10" fill="#1a1920" stroke="#3e3b4a" />
      </g>
      <path d="M0 -96 L-7 -110 H7 Z" className={s.pointer} data-glow={glow || undefined} />
    </svg>
  );
}

export function SafeGame({ seed, onFinish }: GameViewProps) {
  const safes = useMemo(() => createSafes(seed), [seed]);
  const [vi, setVi] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [si, setSi] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [rot, setRot] = useState(0);
  const [sets, setSets] = useState<Setting[]>([]);
  const [bonus, setBonus] = useState(0);
  const setsRef = useRef<Setting[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ a: number; rot: number } | null>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts(6);
  const safe = safes[vi]!;
  const safeSets = useMemo(() => {
    const before = safes.slice(0, vi).reduce((t, v) => t + v.stops.length, 0);
    return sets.slice(before, before + safe.stops.length);
  }, [sets, safes, vi, safe.stops.length]);
  const last = sets[sets.length - 1];
  const value = valueOf(rot);

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  // The combination plays itself out, then the dial goes back to 0 for you.
  useEffect(() => {
    let ms = 0;
    let go = () => {};
    if (phase === "intro") {
      ms = 1200;
      go = () => {
        setSi(0);
        setStopped(false);
        setRot(0);
        setPhase("arm");
      };
    } else if (phase === "arm") {
      // A beat on 0 first, so the first turn is seen from the start.
      ms = 600;
      go = () => {
        setRot(safe.dirs[0]! * safe.travel[0]! * DEG);
        setPhase("show");
      };
    } else if (phase === "show") {
      if (!stopped) {
        ms = spinMs(safe.travel[si]!);
        go = () => {
          sfx.tick(true);
          setStopped(true);
        };
      } else {
        ms = safe.stopMs;
        go = () => {
          if (si + 1 < safe.stops.length) {
            setSi(si + 1);
            setStopped(false);
            setRot((r) => r + safe.dirs[si + 1]! * safe.travel[si + 1]! * DEG);
          } else {
            setPhase("ready");
            // Back to 0 the short way, so it doesn't replay anything.
            setRot((r) => Math.round(r / 360) * 360);
          }
        };
      }
    } else if (phase === "ready") {
      ms = 900;
      go = () => {
        setSi(0);
        setRot(0);
        setPhase("input");
      };
    } else if (phase === "feedback") {
      ms = last?.close ? 750 : 1400;
      go = () => {
        if (si + 1 < safe.stops.length) {
          setSi(si + 1);
          setPhase("input");
          return;
        }
        if (opens(setsRef.current.slice(-safe.stops.length))) {
          setBonus((b) => b + OPEN_BONUS);
          sfx.solved();
          burst({ x: 50, y: 45, tone: "great", label: `Cracked +${OPEN_BONUS}`, sparks: 18, spread: 100 });
        } else sfx.thud();
        setPhase("done");
      };
    } else return;
    const id = window.setTimeout(go, ms);
    return () => window.clearTimeout(id);
  }, [phase, si, stopped, safe, last, burst]);

  // Soft clicks while the dial spins on its own.
  useEffect(() => {
    if (phase !== "show" || stopped) return;
    const id = window.setInterval(() => sfx.tick(), 120);
    return () => window.clearInterval(id);
  }, [phase, stopped, si]);

  const nudge = useCallback(
    (n: number) => {
      if (phase !== "input") return;
      // "+" raises the number under the pointer, which turns the dial anticlockwise.
      setRot((r) => Math.round(r / DEG) * DEG - n * DEG);
      sfx.tick();
    },
    [phase],
  );

  const set = useCallback(() => {
    if (phase !== "input") return;
    const r = scoreStop(safe.stops[si]!, value, streakOf(setsRef.current, (x) => x.close));
    setsRef.current = [...setsRef.current, r];
    setSets(setsRef.current);
    setRot((x) => Math.round(x / DEG) * DEG);
    if (r.close) burst({ x: 50, y: 6, tone: r.off === 0 && r.multiplier >= 1.3 ? "great" : "good", sparks: 10, spread: 50 });
    setPhase("feedback");
  }, [phase, safe, si, value, burst]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase !== "input") return;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") {
        e.preventDefault();
        nudge(e.shiftKey ? 5 : 1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
        e.preventDefault();
        nudge(e.shiftKey ? -5 : -1);
      } else if (e.key === "Enter" || e.key === " ") {
        if ((e.target as HTMLElement | null)?.tagName === "BUTTON") return;
        e.preventDefault();
        set();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, nudge, set]);

  // Turning the dial by hand: follow the angle of the pointer around the centre.
  const angleAt = (e: ReactPointerEvent) => {
    const b = dialRef.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (b.top + b.height / 2), e.clientX - (b.left + b.width / 2)) * 180) / Math.PI;
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== "input") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { a: angleAt(e), rot };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || phase !== "input") return;
    const a = angleAt(e);
    let delta = a - d.a;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    const next = d.rot + delta;
    if (valueOf(next) !== valueOf(d.rot)) sfx.tick();
    drag.current = { a, rot: next };
    setRot(next);
  };
  const onUp = () => {
    if (!drag.current) return;
    drag.current = null;
    setRot((r) => Math.round(r / DEG) * DEG);
  };

  const next = useCallback(() => {
    if (vi + 1 < safes.length) {
      setVi(vi + 1);
      setSi(0);
      setRot(0);
      setStopped(false);
      setPhase("intro");
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = setsRef.current;
    onFinish({
      score: sumPoints(all) + bonus,
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((x) => x.points > 0),
    });
  }, [vi, safes.length, bonus, onFinish]);

  const score = sumPoints(sets) + bonus;
  const streak = streakOf(sets, (x) => x.close);
  const cracked = phase === "done" && opens(safeSets);

  const marks: { t: number; tone: string }[] = [];
  if (phase === "feedback" && last) marks.push({ t: safe.stops[si]!, tone: "target" });
  if (phase === "done") safe.stops.forEach((t, i) => marks.push({ t, tone: safeSets[i]?.close ? "target" : "missed" }));

  let prompt: ReactNode = "Watch where it stops";
  if (phase === "intro") prompt = `Safe ${vi + 1}`;
  else if (phase === "ready") prompt = "Back to 0";
  else if (phase === "input") prompt = `Stop ${si + 1} of ${safe.stops.length}`;
  else if (phase === "feedback" && last)
    prompt =
      last.points > 0 ? (
        <PointsLine points={last.points} parts={[last.off === 0 ? "dead on" : `${last.off} off`]} multiplier={last.multiplier} silent={!last.close} />
      ) : (
        <span className={s.bad}>
          <MissSound />
          {last.off} ticks off
        </span>
      );
  else if (phase === "done") prompt = cracked ? <span className={s.good}>Cracked +{OPEN_BONUS}</span> : "Still locked";

  // The near-miss chime for a partial hit (PointsLine is silent for those).
  useEffect(() => {
    if (phase === "feedback" && last && last.points > 0 && !last.close) sfx.near();
  }, [phase, last]);

  const dir = safe.dirs[si] ?? 1;
  const showing = phase === "show";

  return (
    <div className={s.game} ref={rootRef} data-testid="safe" data-phase={phase} data-safe={vi} data-target={phase === "input" ? safe.stops[si] : undefined} data-value={value}>
      <GameHud round={vi + 1} rounds={safes.length} label="Safe" prompt={prompt} score={score} timer={null} />
      <div className={`${k.stage} ${s.stage}`}>
        {phase === "intro" ? (
          <div className={s.card} key={`i${vi}`}>
            <span className={s.eyebrow}>Safe {vi + 1}</span>
            <span className={s.big}>{safe.stops.length} numbers</span>
            <span className={s.sub}>Watch the dial, then turn it to the same stops</span>
          </div>
        ) : (
          <div className={s.vault} data-open={cracked || undefined} key={`v${vi}`}>
            <div className={s.inside} aria-hidden>
              <Glyph shape="diamond" colour="#b18cff" size={54} />
              <Glyph shape="hexagon" colour="#5fd98a" size={36} />
              <Glyph shape="star" colour="#ffd84d" size={40} />
            </div>
            <div className={s.door}>
              <span className={s.bolt} data-p="tl" />
              <span className={s.bolt} data-p="tr" />
              <span className={s.bolt} data-p="bl" />
              <span className={s.bolt} data-p="br" />
              <div
                ref={dialRef}
                className={s.dialWrap}
                data-active={phase === "input" || undefined}
                data-testid="safe-dial"
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
              >
                <Dial rot={rot} spinning={showing || phase === "ready"} ms={showing ? spinMs(safe.travel[si]!) : 700} marks={marks} glow={showing && stopped} />
              </div>
            </div>
            <Bursts bursts={bursts} />
          </div>
        )}
      </div>

      <div className={s.panel}>
        <div className={s.pips} aria-hidden>
          {phase !== "intro" &&
            safe.stops.map((_, i) => {
              const r = safeSets[i];
              const st = r ? (r.close ? "right" : r.points > 0 ? "near" : "wrong") : (showing && (i < si || (i === si && stopped))) || ((phase === "input" || phase === "feedback") && i === si) ? "now" : undefined;
              return <span key={i} data-state={st} />;
            })}
        </div>
        {showing && (
          <p className={s.dir} key={`d${si}`}>
            <span aria-hidden>{dir === 1 ? "↻" : "↺"}</span> {dir === 1 ? "Turning right" : "Turning left"}
          </p>
        )}
        {(phase === "input" || phase === "feedback") && (
          <div className={s.controls}>
            <button type="button" className={`${k.option} ${s.step}`} onClick={() => nudge(-1)} disabled={phase !== "input"} aria-label="One down" data-testid="safe-minus">
              −
            </button>
            <span className={`${s.readout} num`} data-testid="safe-readout">
              {String(value).padStart(2, "0")}
            </span>
            <button type="button" className={`${k.option} ${s.step}`} onClick={() => nudge(1)} disabled={phase !== "input"} aria-label="One up" data-testid="safe-plus">
              +
            </button>
            <button type="button" className={`${k.option} ${s.setBtn}`} onClick={set} disabled={phase !== "input"} data-testid="safe-set">
              Set
            </button>
          </div>
        )}
        {phase === "input" && si === 0 && <p className={s.hint}>Drag the dial round, or use − and +. Then Set.</p>}
        {phase === "done" && (
          <div className={s.after}>
            <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="safe-next">
              {vi + 1 < safes.length ? "Next safe" : "See results"} →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
