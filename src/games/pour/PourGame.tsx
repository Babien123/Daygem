"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Shades } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import { judgedParts } from "@/games/kit/estimationScore";
import ui from "@/games/kit/EstimationUi.module.css";
import { drone, type Drone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx, soundOn } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, DRINKS, FALL_MS, GLASS_NAME, type GlassKind, levelOf, type Pour, radiusAt, ROUNDS, scorePour, volumeTable } from "./logic";
import s from "./Pour.module.css";

type Phase = "ready" | "pouring" | "settling" | "reveal";

// Glass geometry in the SVG.
const CX = 100;
const TOP = 62;
const BOT = 214;
const H = BOT - TOP;
const W = 76;
const MOUTH = 27;
const yOf = (level: number) => BOT - Math.max(0, Math.min(1, level)) * H;
const STEMMED: GlassKind[] = ["cone", "goblet", "flute"];
/** Soft lamps in the room behind the glass: x, y, size. The outer ones show on wide screens. */
const LAMPS = [[-150, 70, 26], [-96, 150, 15], [-52, 40, 34], [16, 118, 13], [30, 26, 20], [186, 150, 17], [232, 62, 30], [284, 138, 20], [338, 40, 24]] as const;

/** One wall of the glass from its foot to its rim (side -1 = left, 1 = right), `inset` in from the edge. */
function wall(kind: GlassKind, side: -1 | 1, inset = 0, from = 0, to = 1) {
  return Array.from({ length: 41 }, (_, i) => {
    const y = from + ((to - from) * i) / 40;
    return `${(CX + side * Math.max(0, radiusAt(kind, y) * W - inset)).toFixed(2)} ${yOf(y).toFixed(2)}`;
  });
}
/** The outline of the glass, from rim to rim. */
const glassPath = (kind: GlassKind) => `M${[...wall(kind, -1).reverse(), ...wall(kind, 1)].join(" L")}`;

function wave(level: number, amp: number, phase: number) {
  const y = yOf(level);
  const pts: string[] = [];
  for (let x = 0; x <= 200; x += 10) pts.push(`${x} ${(y + Math.sin(x / 13 + phase) * amp + Math.sin(x / 7 - phase * 1.7) * amp * 0.4).toFixed(2)}`);
  return { surface: `M${pts.join(" L")}`, body: `M${pts.join(" L")} L200 260 L0 260 Z` };
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
const FRACTION: Record<string, string> = { half: "1/2", "a third": "1/3", "two thirds": "2/3", "a quarter": "1/4", "three quarters": "3/4" };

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
  const youR = radiusAt(r.glass, shown) * W;
  const foot = STEMMED.includes(r.glass);
  const base = foot ? BOT + 25 : BOT + 11;
  const outline = useMemo(() => glassPath(r.glass), [r.glass]);

  let prompt: ReactNode;
  if (res) {
    prompt = res.points > 0 ? <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} /> : <PointsLine points={0} parts={[]} multiplier={1} missText={res.spilled ? "Spilled! +0" : "+0 · way off"} />;
  } else if (t.kind === "line")
    prompt = t.hides ? (
      phase === "ready" ? (
        <span>
          Fill it <span className={ui.target}>to the line</span>. It hides when you pour
        </span>
      ) : (
        "Where was the line?"
      )
    ) : (
      <span>
        Fill it <span className={ui.target}>to the line</span>
      </span>
    );
  else
    prompt = (
      <span>
        Fill it <span className={ui.target}>{t.label}</span> full, by volume
      </span>
    );

  const detail = res
    ? res.spilled
      ? "spilled over"
      : Math.abs(res.signed) < (t.kind === "line" ? 0.05 : 0.5)
        ? "dead on"
        : t.kind === "line"
          ? `${Math.abs(res.signed).toFixed(1)}% too ${res.signed < 0 ? "low" : "high"}`
          : `${pct(res.share)} full, not ${pct(t.frac)}`
    : "";

  return (
    <div className={ui.game}>
      <GameHud round={index + 1} rounds={ROUNDS} label="Glass" prompt={prompt} score={sumPoints(pours)} />
      <div className={ui.split}>
        <button
          type="button"
          className={`${k.stage} ${ui.board} ${s.stage}`}
          data-testid="pour-stage"
          data-phase={phase}
          data-hold-ms={r.holdMs}
          data-tier={res?.tier}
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
          {res?.tier === "perfect" && <span className={ui.flash} />}
          <svg viewBox="0 -4 200 272" className={ui.svg} key={index}>
            <Shades id={id} hues={["green", "ivory"]} />
            <defs>
              <clipPath id={`${id}-in`}>
                <path d={`${outline} Z`} />
              </clipPath>
              <linearGradient id={`${id}-drink`} gradientUnits="userSpaceOnUse" x1="0" y1={TOP} x2="0" y2={BOT}>
                <stop offset="0" stopColor={drink.bottom} stopOpacity={0} />
                <stop offset="1" stopColor={drink.bottom} />
              </linearGradient>
            </defs>

            {/* The room: lamps behind, and a table that runs out to both sides. */}
            <circle cx={CX} cy={134} r={112} className={s.glow} />
            <circle cx={CX} cy={134} r={84} className={s.glow} />
            {LAMPS.map(([x, y, size]) => (
              <circle key={x} cx={x} cy={y} r={size} className={s.lamp} />
            ))}
            <rect x={-500} y={BOT - 10} width={1200} height={400} className={s.table} />
            <rect x={-500} y={BOT - 10} width={1200} height={1.6} className={s.edge} />
            <ellipse cx={CX} cy={base + 3} rx={62} ry={10.5} className={s.coasterEdge} />
            <ellipse cx={CX} cy={base} rx={62} ry={10.5} className={s.coaster} />

            {/* The bottle leans in and out from its mouth. */}
            <g className={s.bottle} data-on={pouring || undefined}>
              <g transform="translate(98 20)">
                <path d="M4 -6 H44 C57 -6 57 -25 74 -25 H176 Q184 -25 184 -17 V17 Q184 25 176 25 H74 C57 25 57 6 44 6 H4 Z" fill="#4be59a" />
                <path d="M4 -6 H44 C57 -6 57 -25 74 -25 H176 Q184 -25 184 -17 V17 Q184 25 176 25 H74 C57 25 57 6 44 6 H4 Z" fill={`url(#${id}-green-bar)`} />
                <rect x={88} y={-25} width={50} height={50} fill="#fffaf1" />
                <rect x={88} y={-25} width={50} height={50} fill={`url(#${id}-ivory-bar)`} />
                <circle cx={113} cy={-2} r={13} fill={drink.top} />
                <path d="M10 -2.6 H42 M80 -16 H170" className={s.gleam} />
                <rect x={0} y={-8} width={9} height={16} rx={3} fill="#fffaf1" />
                <rect x={0} y={-8} width={9} height={16} rx={3} fill={`url(#${id}-ivory-bar)`} />
              </g>
            </g>

            {/* The glass: what stands behind the drink. */}
            {foot ? (
              <>
                <ellipse cx={CX} cy={base - 1} rx={39} ry={6.4} className={s.foot} />
                <path d={`M${CX} ${BOT - 2} V${base - 2}`} className={s.stem} />
              </>
            ) : (
              <path d={`M${CX - radiusAt(r.glass, 0) * W} ${BOT} H${CX + radiusAt(r.glass, 0) * W} l-2 10 H${CX - radiusAt(r.glass, 0) * W + 2} Z`} className={s.base} />
            )}
            <path d={`${outline} Z`} className={s.glass} />
            <g clipPath={`url(#${id}-in)`}>
              <path d={w.body} fill={drink.top} />
              <path d={w.body} fill={`url(#${id}-drink)`} />
              {shown > 0.08 &&
                [0, 1, 2, 3, 4, 5, 6].map((i) => (
                  <circle key={i} className={s.bubble} cx={CX - 36 + i * 12 + (i % 2) * 5} cy={BOT - 4} r={1.5 + (i % 3) * 0.9} stroke={drink.foam} style={{ "--rise": `${-(BOT - surfaceY - 8)}px`, animationDelay: `${i * 310}ms` } as CSSProperties} />
                ))}
              <path d={w.surface} className={s.foam} stroke={drink.foam} />
              <path d={`M${wall(r.glass, -1, 9, 0.02, 0.98).join(" L")}`} className={s.sheen} />
            </g>

            {streamOn && (
              <>
                <rect x={CX - 3.4} y={tailY} width={6.8} height={Math.max(0, Math.min(headY, surfaceY) - tailY)} rx={3.4} fill={drink.top} />
                <rect x={CX - 1.9} y={tailY + 2} width={1.7} height={Math.max(0, Math.min(headY, surfaceY) - tailY - 4)} rx={0.85} fill={drink.foam} />
              </>
            )}
            {pouring && since > FALL_MS && (
              <g fill={drink.foam}>
                <ellipse cx={CX} cy={surfaceY} rx={10 + Math.sin(now / 40) * 2} ry={2.6} />
                {[-13, -7, 7, 13].map((x, i) => (
                  <circle key={x} cx={CX + x} cy={surfaceY} r={1.7} className={s.splash} style={{ "--to": `${x * 0.7}px`, animationDelay: `${i * 90}ms` } as CSSProperties} />
                ))}
              </g>
            )}
            {spill && (
              <g stroke={drink.top} className={s.spill}>
                <path d={`M${wall(r.glass, -1, -4).reverse().join(" L")}`} pathLength={1} />
                <path d={`M${wall(r.glass, 1, -4).reverse().join(" L")}`} pathLength={1} />
                <ellipse cx={CX} cy={base + 1} rx={70} ry={9} fill={drink.top} stroke="none" />
              </g>
            )}
            <path d={outline} className={s.wall} />
            <path d={`M${wall(r.glass, 1, 8, 0.4, 0.72).join(" L")}`} className={s.shine} />

            {/* Where to stop. On the reveal the left arrow is yours. */}
            {(lineVisible || (res && t.kind === "volume")) && (
              <g className={s.goal} data-reveal={res ? "" : undefined}>
                <path d={`M${CX - goalR - 9} ${goalY} H${CX + goalR + 9}`} className={s.casing} />
                <path d={`M${CX - goalR - 9} ${goalY} H${CX + goalR + 9}`} className={s.line} />
                {!res && <path d={`M${CX - goalR - 21} ${goalY - 6} l10 6 l-10 6 Z`} className={s.arrow} />}
                <path d={`M${CX + goalR + 21} ${goalY - 6} l-10 6 l10 6 Z`} className={s.arrow} />
                {t.kind === "volume" && (
                  <text x={Math.min(185, CX + goalR + 14)} y={goalY - 11}>
                    {FRACTION[t.label] ?? t.label}
                  </text>
                )}
              </g>
            )}
            {res && !res.spilled && (
              <g className={s.you} data-tier={res.tier}>
                <path d={`M${CX - youR - 21} ${surfaceY - 6} l12 6 l-12 6 Z`} />
                {/* On the side away from the line, so that it never covers it. */}
                <text x={Math.max(16, CX - youR - 15)} y={surfaceY > goalY + 1 ? surfaceY + 19 : surfaceY - 11}>
                  You
                </text>
              </g>
            )}
          </svg>
          {phase === "ready" && <span className={`${ui.note} ${s.press}`}>Press and hold</span>}
        </button>
        <Aside
          goal={
            t.kind === "volume" ? (
              <>
                <b data-words>{t.label[0]!.toUpperCase() + t.label.slice(1)}</b>
                full, by volume
              </>
            ) : (
              <>
                <b data-words>To the line</b>
                {t.hides ? "It hides when you pour" : `in a ${GLASS_NAME[r.glass]}`}
              </>
            )
          }
          hint={
            pouring ? (
              "Let go to stop. What's in the air still lands."
            ) : (
              <>
                One pour per glass, no topping up.<span className={s.keys}> Or hold the space bar.</span>
              </>
            )
          }
          result={res ? { tier: res.tier, detail } : null}
          next={res ? { text: index + 1 < ROUNDS ? "Next glass" : "See results", onClick: next } : null}
        />
      </div>
    </div>
  );
}
