"use client";

import { type CSSProperties, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Shades, Solid } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import type { Tier } from "@/games/kit/estimationScore";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { createTargets, ROUNDS, scoreStop, type Stop, verdict, VISIBLE_MS } from "./logic";
import { Track } from "./Track";
import s from "./Tick.module.css";

const fmt = (ms: number) => (ms / 1000).toFixed(2);
const signed = (err: number) => (Math.abs(err) < 5 ? "0.00" : `${err > 0 ? "+" : "−"}${fmt(Math.abs(err))}`);

/** The frame and the tile: gold for a perfect stop, green to 0.15 s, amber to 0.45, then red. As in the words of verdict(). */
const tierOf = (err: number): Tier => {
  const e = Math.abs(err);
  return e <= 15 ? "perfect" : e <= 150 ? "great" : e <= 450 ? "off" : "miss";
};

const at = (turn: number, r: number) => [100 + Math.sin(turn * Math.PI * 2) * r, 132 - Math.cos(turn * Math.PI * 2) * r] as const;

/** The stopwatch itself: crown, two buttons, a silver rim and a white dial with a hundred ticks round it. */
function Watch() {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 200 236" className={s.case} aria-hidden>
      <Shades id={id} hues={["silver", "gold"]} />
      <defs>
        <linearGradient id={`${id}-knob`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#b84a04" stopOpacity={0.75} />
          <stop offset="0.35" stopColor="#b84a04" stopOpacity={0} />
          <stop offset="1" stopColor="#b84a04" stopOpacity={0.85} />
        </linearGradient>
      </defs>
      <circle cx="100" cy="139" r="93" className={s.shadow} />
      {[-41, 41].map((a) => (
        <g key={a} transform={`rotate(${a} 100 132)`}>
          <rect x="94" y="32" width="12" height="14" fill="#c9ccf2" />
          <rect x="88" y="20" width="24" height="15" rx="5" fill="#ffb52a" />
          <rect x="88" y="20" width="24" height="15" rx="5" fill={`url(#${id}-knob)`} />
        </g>
      ))}
      <rect x="91" y="26" width="18" height="18" fill="#c9ccf2" />
      <g className={s.crown}>
        <rect x="78" y="4" width="44" height="25" rx="8" fill="#ffb52a" />
        <rect x="78" y="4" width="44" height="25" rx="8" fill={`url(#${id}-knob)`} />
        <path d="M88 9V24 M96 9V24 M104 9V24 M112 9V24" className={s.ridge} />
      </g>
      <Solid id={id} hue="silver" d="M8 132 a92 92 0 1 0 184 0 a92 92 0 1 0 -184 0 Z" />
      <circle cx="100" cy="132" r="81" className={s.groove} />
      <circle cx="100" cy="132" r="78" fill="#ffffff" />
      {Array.from({ length: 100 }, (_, i) => {
        const long = i % 5 === 0;
        const [x0, y0] = at(i / 100, long ? 68 : 71.5);
        const [x1, y1] = at(i / 100, 75);
        return <line key={i} x1={x0} y1={y0} x2={x1} y2={y1} className={s.tick} data-long={long || undefined} />;
      })}
    </svg>
  );
}

export function TickGame({ seed, onFinish }: GameViewProps) {
  const targets = useMemo(() => createTargets(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ready" | "running" | "stopped">("ready");
  const [results, setResults] = useState<Stop[]>([]);
  const [hidden, setHidden] = useState(false);
  const clockRef = useRef<HTMLSpanElement>(null);
  const startedAt = useRef(0);
  const gameStart = useRef(0);
  const resultsRef = useRef<Stop[]>([]);
  const finished = useRef(false);
  const target = targets[index]!;

  useEffect(() => {
    if (phase !== "running") return;
    let raf = 0;
    const loop = (now: number) => {
      const el = Math.max(0, now - startedAt.current);
      if (clockRef.current) clockRef.current.textContent = el < VISIBLE_MS ? fmt(el) : "?.??";
      if (el >= VISIBLE_MS) setHidden(true);
      if (el > target + 6000) return stop(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const begin = (at: number) => {
    if (!gameStart.current) gameStart.current = performance.now();
    startedAt.current = at;
    setHidden(false);
    setPhase("running");
  };
  const stop = (at: number) => {
    const res = scoreStop(target, at - startedAt.current);
    resultsRef.current = [...resultsRef.current, res];
    setResults(resultsRef.current);
    setPhase("stopped");
  };
  const press = (at: number) => {
    if (phase === "ready") begin(at);
    else if (phase === "running") stop(at);
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setPhase("ready");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === " ") {
        e.preventDefault();
        press(performance.now());
      }
      if (e.key === "Enter" && phase === "stopped") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "stopped" ? results[index] : undefined;
  const tier = res && tierOf(res.err);
  const away = phase === "running" && hidden;
  // Where your stop landed on a ±1.2 s scale around the target.
  const offPct = res ? Math.max(-1, Math.min(1, res.err / 1200)) * 48 : 0;

  return (
    <div className={ui.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          res ? (
            <PointsLine points={res.points} parts={[`${signed(res.err)} s`]} multiplier={1} missText="+0 · over a second off" />
          ) : (
            <span>
              Stop at <span className={`${ui.target} ${s.aim} num`}>{fmt(target)} s</span>
            </span>
          )
        }
        score={sumPoints(results)}
      />
      <div className={ui.split}>
        <button
          type="button"
          className={`${k.stage} ${ui.board} ${s.stage}`}
          data-phase={phase}
          data-tier={tier}
          data-testid="tick-watch"
          onPointerDown={(e) => {
            e.preventDefault();
            press(performance.now());
          }}
        >
          <Track />
          {tier === "perfect" && <span className={ui.flash} />}
          <span className={s.watch} data-away={away || undefined}>
            <Watch />
            {/* One turn a second, with a tail of light. When the clock hides, only a shadow of it is left in the mist. */}
            <span className={s.sweep} data-running={phase === "running" || undefined} style={res && ({ "--stop": `${(res.ms % 1000) / 1000}turn` } as CSSProperties)}>
              <i />
            </span>
            <span className={s.mist} aria-hidden>
              <i />
              <i />
              <i />
            </span>
            <span className={s.hub} data-tier={tier}>
              <span ref={clockRef} className={`${s.clock} num`}>
                {res ? fmt(res.ms) : "0.00"}
              </span>
              <span className={s.unit}>{res ? `${signed(res.err)} s` : "seconds"}</span>
            </span>
          </span>
          {res ? (
            <span className={s.scale} aria-hidden>
              Early
              <span className={s.track}>
                <i data-tier={tier} style={{ left: `${50 + offPct}%` }} />
              </span>
              Late
            </span>
          ) : (
            <span className={`${ui.note} ${s.call}`} data-calm={(phase === "running" && !hidden) || undefined}>
              {phase === "ready" ? "Tap to start" : hidden ? "Tap to stop" : "Feel the time…"}
            </span>
          )}
        </button>
        <Aside
          goal={
            <>
              Stop at
              <b className="num" data-testid="tick-target" data-ms={target}>
                {fmt(target)}
              </b>
              seconds
            </>
          }
          hint={
            phase === "ready" ? (
              <>
                The clock hides after one second. Stop it by feel.<span className={s.keys}> Or use the space bar.</span>
              </>
            ) : (
              "Count the seconds in your head."
            )
          }
          result={res && tier ? { tier, label: verdict(res.err), detail: Math.abs(res.err) < 5 ? "exactly!" : `${fmt(Math.abs(res.err))} s ${res.err < 0 ? "early" : "late"}` } : null}
          next={res ? { text: index + 1 < ROUNDS ? "Next" : "See results", onClick: next } : null}
        />
      </div>
    </div>
  );
}
