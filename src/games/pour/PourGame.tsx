"use client";

import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { EstimationVerdict } from "@/games/kit/EstimationVerdict";
import { judgedParts } from "@/games/kit/estimationScore";
import ui from "@/games/kit/EstimationUi.module.css";
import { drone, type Drone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx, soundOn } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, DRINKS, FALL_MS, GLASS_NAME, type GlassKind, levelOf, type Pour, radiusAt, ROUNDS, scorePour, volumeTable } from "./logic";
import s from "./Pour.module.css";

type Phase = "ready" | "pouring" | "settling" | "reveal";

// Glass geometry in the SVG (viewBox 0 0 200 260).
const CX = 100;
const TOP = 62;
const BOT = 214;
const H = BOT - TOP;
const W = 76;
const MOUTH = 24;
const yOf = (level: number) => BOT - Math.max(0, Math.min(1, level)) * H;
const STEMMED: GlassKind[] = ["cone", "goblet", "flute"];

function glassPath(kind: GlassKind, closed: boolean) {
  const n = 48;
  const left: string[] = [];
  const right: string[] = [];
  for (let k = 0; k <= n; k++) {
    const y = 1 - k / n;
    const r = radiusAt(kind, y) * W;
    left.push(`${(CX - r).toFixed(2)} ${yOf(y).toFixed(2)}`);
    right.unshift(`${(CX + r).toFixed(2)} ${yOf(y).toFixed(2)}`);
  }
  return `M${left.join(" L")} L${right.join(" L")}${closed ? " Z" : ""}`;
}

function wave(level: number, amp: number, phase: number) {
  const y = yOf(level);
  const pts: string[] = [];
  for (let x = 0; x <= 200; x += 10) pts.push(`${x} ${(y + Math.sin(x / 13 + phase) * amp + Math.sin(x / 7 - phase * 1.7) * amp * 0.4).toFixed(2)}`);
  return { surface: `M${pts.join(" L")}`, body: `M${pts.join(" L")} L200 260 L0 260 Z` };
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function PourGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [pours, setPours] = useState<Pour[]>([]);
  const [now, setNow] = useState(0);
  const poursRef = useRef<Pour[]>([]);
  const phaseRef = useRef<Phase>("ready");
  const t0 = useRef(0);
  const t1 = useRef<number | null>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const hum = useRef<Drone | null>(null);
  const id = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const table = useMemo(() => volumeTable(r.glass), [r.glass]);
  const total = table[table.length - 1]!;
  const drink = DRINKS[r.drink]!;

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  useEffect(() => {
    gameStart.current = performance.now();
    return () => hum.current?.stop();
  }, []);

  /** Share of the glass's volume that has landed by time t. */
  const shareAt = useCallback(
    (t: number) => {
      if (phaseRef.current === "ready") return 0;
      const end = t1.current ?? Infinity;
      return Math.max(0, Math.min(t - FALL_MS, end) - t0.current) / r.fillMs;
    },
    [r.fillMs],
  );

  const stop = useCallback(() => {
    if (phaseRef.current !== "pouring" || t1.current !== null) return;
    t1.current = performance.now();
    hum.current?.setLevel(0.0001);
  }, []);

  const start = useCallback(() => {
    if (phaseRef.current !== "ready") return;
    void unlockAudio();
    t0.current = performance.now();
    t1.current = null;
    setNow(t0.current);
    go("pouring");
    sfx.whoosh();
    if (soundOn()) {
      hum.current?.stop();
      hum.current = drone(170, { type: "triangle", gain: 0.05 });
    }
  }, []);

  // The pour itself: time-based, so it runs the same at 60 or 120 Hz.
  useEffect(() => {
    if (phase !== "pouring" && phase !== "settling") return;
    let raf = 0;
    const loop = (t: number) => {
      const tt = Math.max(t, t0.current);
      setNow(tt);
      const share = shareAt(tt);
      // Rising pitch as the glass fills, like a real bottle.
      hum.current?.setFreq(170 + 520 * Math.min(1.1, levelOf(table, share * total)));
      if (phaseRef.current === "pouring") {
        if (share > 1.06 && t1.current === null) t1.current = tt - FALL_MS;
        if (t1.current !== null && tt >= t1.current + FALL_MS) {
          hum.current?.stop();
          hum.current = null;
          go("settling");
        }
      } else if (t1.current !== null && tt >= t1.current + FALL_MS + 380) {
        const held = t1.current - t0.current;
        const p = scorePour(r, held, streakOf(poursRef.current, (x) => x.kept));
        poursRef.current = [...poursRef.current, p];
        setPours(poursRef.current);
        if (p.spilled) sfx.thud();
        go("reveal");
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, r, shareAt, table, total]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) {
      t1.current = null;
      go("ready");
      setIndex(index + 1);
      sfx.tap();
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = poursRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === " " && !e.repeat) {
        e.preventDefault();
        start();
      }
      if (e.key === "Enter" && phaseRef.current === "reveal") next();
    };
    const up = (e: KeyboardEvent) => {
      if (e.key === " ") stop();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [start, stop, next]);

  const res = phase === "reveal" ? pours[index] : undefined;
  const share = phase === "reveal" && res ? res.share : shareAt(now);
  const level = levelOf(table, share * total);
  const shown = Math.min(1, level);
  const spill = level > 1;
  const pouring = phase === "pouring";
  const released = t1.current !== null;
  const since = now - t0.current;
  const amp = pouring ? 1.8 : phase === "settling" && t1.current !== null ? 1.8 * Math.exp(-(now - t1.current - FALL_MS) / 260) : 0;
  const w = wave(shown, shown > 0.002 ? amp : 0, now / 90);
  const surfaceY = yOf(shown);
  // Stream: the head falls on press, the tail falls after release.
  const fall = (ms: number) => MOUTH + (surfaceY - MOUTH) * Math.min(1, Math.max(0, ms / FALL_MS) ** 2);
  const headY = pouring || phase === "settling" ? fall(since) : MOUTH;
  const tailY = released ? fall(now - t1.current!) : MOUTH;
  const streamOn = (pouring || phase === "settling") && tailY < surfaceY - 0.5;
  const t = r.target;
  const lineVisible = t.kind === "line" && (phase === "ready" || !t.hides || phase === "reveal");
  const goalY = yOf(r.goal);
  const goalR = radiusAt(r.glass, r.goal) * W;
  const tier = res?.tier;

  let prompt: ReactNode;
  if (res) {
    prompt = res.points > 0 ? <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} /> : <PointsLine points={0} parts={[]} multiplier={1} missText={res.spilled ? "Spilled! +0" : "+0 · way off"} />;
  } else if (t.kind === "line") prompt = t.hides ? (phase === "ready" ? "Fill to the line. It hides when you pour" : "Where was the line?") : "Fill it to the line";
  else
    prompt = (
      <>
        Fill it <span className={ui.target}>{t.label}</span> full, by volume
      </>
    );

  const detail = res
    ? res.spilled
      ? "spilled over"
      : t.kind === "line"
        ? Math.abs(res.signed) < 0.05 ? "dead on" : `${Math.abs(res.signed).toFixed(1)}% ${res.signed < 0 ? "low" : "high"}`
        : `${pct(res.share)} poured · ${t.label} is ${pct(t.frac)}`
    : "";

  return (
    <div className={ui.game}>
      <GameHud round={index + 1} rounds={ROUNDS} label="Glass" prompt={prompt} score={sumPoints(pours)} timer={null} />
      <button
        type="button"
        className={`${ui.stage} ${s.stage}`}
        data-testid="pour-stage"
        data-phase={phase}
        data-hold-ms={r.holdMs}
        data-tier={tier}
        aria-label="Hold to pour"
        onPointerDown={(e) => {
          if (phaseRef.current === "reveal") return;
          try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic or already released pointer */
    }
          start();
        }}
        onPointerUp={stop}
        onPointerCancel={stop}
        onContextMenu={(e) => e.preventDefault()}
        onClick={() => phaseRef.current === "reveal" && next()}
      >
        <svg viewBox="0 0 200 260" className={s.svg} key={index}>
          <defs>
            <clipPath id={`in${id}`}>
              <path d={glassPath(r.glass, true)} />
            </clipPath>
            <linearGradient id={`liq${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={drink.top} />
              <stop offset="1" stopColor={drink.bottom} />
            </linearGradient>
            <linearGradient id={`gl${id}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.1" />
              <stop offset="0.25" stopColor="#ffffff" stopOpacity="0.02" />
              <stop offset="0.8" stopColor="#ffffff" stopOpacity="0.04" />
              <stop offset="1" stopColor="#ffffff" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          {/* Bottle */}
          <g className={s.bottle} data-on={pouring || undefined}>
            <path d="M104 20 L112 12 L152 -20 L170 2 L130 32 L118 32 Z" fill="#26323a" stroke="#5c6d77" strokeWidth="1.2" />
            <path d="M101 23 L109 14 L118 24 L110 31 Z" fill="#3a4a54" />
          </g>
          {/* Glass back and stem */}
          <path d={glassPath(r.glass, true)} fill={`url(#gl${id})`} />
          {STEMMED.includes(r.glass) ? (
            <g className={s.stem}>
              <path d={`M${CX - 3} ${BOT} L${CX - 3} ${BOT + 30} L${CX + 3} ${BOT + 30} L${CX + 3} ${BOT} Z`} />
              <ellipse cx={CX} cy={BOT + 33} rx={34} ry={5} />
            </g>
          ) : (
            <path className={s.base} d={`M${CX - radiusAt(r.glass, 0) * W} ${BOT} L${CX + radiusAt(r.glass, 0) * W} ${BOT} L${CX + radiusAt(r.glass, 0) * W - 2} ${BOT + 9} L${CX - radiusAt(r.glass, 0) * W + 2} ${BOT + 9} Z`} />
          )}
          {/* Liquid */}
          <g clipPath={`url(#in${id})`}>
            <path d={w.body} fill={`url(#liq${id})`} />
            <path d={w.surface} fill="none" stroke={drink.foam} strokeWidth="2.4" strokeOpacity="0.9" />
            {shown > 0.08 &&
              [0, 1, 2, 3, 4, 5].map((k) => (
                <circle key={k} className={s.bubble} cx={CX - 30 + k * 12 + (k % 2) * 5} cy={BOT - 4} r={1 + (k % 3) * 0.5} style={{ ["--rise" as string]: `${-(BOT - surfaceY - 6)}px`, animationDelay: `${k * 330}ms` }} />
              ))}
          </g>
          {/* Stream */}
          {streamOn && <rect x={CX - 2.2} y={tailY} width={4.4} height={Math.max(0, Math.min(headY, surfaceY) - tailY)} rx={2} fill={drink.top} className={s.stream} />}
          {pouring && since > FALL_MS && <ellipse cx={CX} cy={surfaceY} rx={7 + Math.sin(now / 40) * 2} ry={2} fill={drink.foam} opacity="0.7" />}
          {spill && (
            <g className={s.spill} fill={drink.top}>
              <rect x={CX - radiusAt(r.glass, 1) * W - 3} y={TOP} width={3} height={BOT - TOP + 8} rx={1.5} />
              <rect x={CX + radiusAt(r.glass, 1) * W} y={TOP} width={3} height={BOT - TOP + 8} rx={1.5} />
              <ellipse cx={CX} cy={BOT + (STEMMED.includes(r.glass) ? 38 : 12)} rx={70} ry={4} opacity="0.6" />
            </g>
          )}
          {/* Glass walls */}
          <path d={glassPath(r.glass, false)} fill="none" className={s.wall} />
          <path d={glassPath(r.glass, false)} fill="none" className={s.shine} transform="translate(5 0) scale(0.95 1)" style={{ transformOrigin: "100px 0" }} />
          {/* Target */}
          {(lineVisible || (res && t.kind === "volume")) && (
            <g className={s.goal} data-reveal={res ? "" : undefined}>
              <line x1={CX - goalR - 8} x2={CX + goalR + 8} y1={goalY} y2={goalY} />
              <text x={CX + goalR + 11} y={goalY + 4}>
                {t.kind === "volume" ? `${t.label}` : res ? "line" : ""}
              </text>
            </g>
          )}
          {res && !res.spilled && (
            <g className={s.you}>
              <line x1={CX - radiusAt(r.glass, shown) * W - 14} x2={CX - radiusAt(r.glass, shown) * W - 4} y1={surfaceY} y2={surfaceY} />
              <text x={CX - radiusAt(r.glass, shown) * W - 17} y={surfaceY + 4} textAnchor="end">
                you
              </text>
            </g>
          )}
        </svg>
        {res && <EstimationVerdict tier={res.tier} detail={detail} />}
        {phase === "ready" && <span className={s.press}>Press and hold</span>}
      </button>
      <div className={ui.footer}>
        {phase === "reveal" ? (
          <button type="button" className={ui.go} onClick={next} autoFocus>
            {index + 1 < ROUNDS ? "Next glass" : "See results"} →
          </button>
        ) : (
          <p className={ui.hint}>
            {pouring ? "Let go to stop. What's in the air still lands." : `One pour per glass · a ${GLASS_NAME[r.glass]}`}
            <span className={ui.keys}> · hold Space</span>
          </p>
        )}
      </div>
    </div>
  );
}
