"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, describe, type Hsb, type HueResult, ROUNDS, scoreGuess, SHOW_MS, toCss } from "./logic";
import s from "./Hue.module.css";

type Phase = "show" | "mix" | "reveal";

export function HueGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>("show");
  const [mix, setMix] = useState<Hsb>(rounds[0]!.start);
  const [results, setResults] = useState<HueResult[]>([]);
  const resultsRef = useRef<HueResult[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[round]!;
  const last = round === ROUNDS - 1;

  useEffect(() => {
    if (round === 0) gameStart.current = performance.now();
    setPhase("show");
    setMix(rounds[round]!.start);
    const id = window.setTimeout(() => setPhase("mix"), SHOW_MS);
    return () => window.clearTimeout(id);
  }, [round, rounds]);

  const submit = () => {
    if (phase !== "mix") return;
    const res = scoreGuess(r.target, mix);
    resultsRef.current = [...resultsRef.current, res];
    setResults(resultsRef.current);
    setPhase("reveal");
  };

  const next = useCallback(() => {
    if (last) {
      if (finished.current) return;
      finished.current = true;
      const all = resultsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
      return;
    }
    setRound((n) => n + 1);
    scrollGameIntoView(rootRef.current);
  }, [last, onFinish]);

  const res = results[round];
  const hueTrack = `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((h) => toCss({ h, s: Math.max(mix.s, 0.6), b: Math.max(mix.b, 0.75) })).join(", ")})`;
  const satTrack = `linear-gradient(90deg, ${toCss({ ...mix, s: 0 })}, ${toCss({ ...mix, s: 1 })})`;
  const briTrack = `linear-gradient(90deg, #000, ${toCss({ ...mix, b: 1 })})`;

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={round + 1}
        rounds={ROUNDS}
        label="Colour"
        prompt={
          phase === "show" ? (
            "Remember this colour"
          ) : phase === "mix" ? (
            "Mix it back from memory"
          ) : (
            <PointsLine points={res?.points ?? 0} parts={[`${res?.match.toFixed(1)}% match`]} multiplier={1} missText="+0 · too far off" />
          )
        }
        score={sumPoints(results)}
        timer={phase === "show" ? { key: `h${round}`, ms: SHOW_MS, tone: "accent" } : null}
      />

      <div className={s.stage} data-phase={phase}>
        {phase === "show" && <div className={s.flash} key={`f${round}`} data-testid="hue-target" style={{ background: toCss(r.target) }} />}
        {phase !== "show" && (
          <div className={s.compare} data-phase={phase}>
            {phase === "reveal" && (
              <div className={s.half} style={{ background: toCss(r.target) }}>
                <span className={s.tag}>Colour</span>
              </div>
            )}
            <div className={s.half} style={{ background: toCss(mix) }} data-testid="hue-mix">
              <span className={s.tag}>{phase === "reveal" ? "Yours" : "Your mix"}</span>
            </div>
            {phase === "reveal" && res && (
              <div className={s.score}>
                <span className={`${s.big} num`} data-tone={res.match >= 85 ? "good" : res.match >= 65 ? "ok" : "off"}>
                  {res.match.toFixed(1)}%
                </span>
                <span className={s.tip}>{describe(r.target, mix)}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {phase === "mix" && (
        <div className={s.sliders}>
          <Slider label="Hue" value={mix.h} min={0} max={360} step={1} track={hueTrack} onChange={(h) => setMix((m) => ({ ...m, h }))} />
          <Slider label="Saturation" value={mix.s} min={0} max={1} step={0.005} track={satTrack} onChange={(v) => setMix((m) => ({ ...m, s: v }))} />
          <Slider label="Brightness" value={mix.b} min={0} max={1} step={0.005} track={briTrack} onChange={(v) => setMix((m) => ({ ...m, b: v }))} />
          <button type="button" className={s.go} onClick={submit}>
            Lock in
          </button>
        </div>
      )}
      {phase === "reveal" && (
        <div className={s.after}>
          <span className={s.meta}>ΔE {res?.dE.toFixed(1)} · 1–2 is barely visible, 10 is clearly different</span>
          <button type="button" className={s.go} onClick={next} ref={focusNoScroll}>
            {last ? "See results" : "Next colour"} →
          </button>
        </div>
      )}
    </div>
  );
}

function Slider({ label, value, min, max, step, track, onChange }: { label: string; value: number; min: number; max: number; step: number; track: string; onChange: (v: number) => void }) {
  return (
    <label className={s.slider}>
      <span className={s.sliderLabel}>{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={s.range}
        style={{ background: track }}
        aria-label={label}
      />
    </label>
  );
}
