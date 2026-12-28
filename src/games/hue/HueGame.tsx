"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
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

  const res = phase === "reveal" ? results[round] : undefined;
  const target = res ? r.target : undefined;
  const set = (part: Partial<Hsb>) => setMix((m) => ({ ...m, ...part }));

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

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-phase={phase}>
          <div className={s.room}>
            {phase === "show" ? (
              <Slab key={`f${round}`} colour={r.target} testId="hue-target" shown />
            ) : (
              <Slab colour={mix} testId="hue-mix">
                <span className={s.tag} data-side="right">
                  {res ? "Yours" : "Your mix"}
                </span>
              </Slab>
            )}
            {res && (
              <>
                {/* Yours stays where it was, and the real one slides in over its left half: edge against edge. */}
                <div className={s.truth}>
                  <Slab colour={r.target}>
                    <span className={s.tag}>Colour</span>
                  </Slab>
                </div>
                <div className={s.medal} data-tone={res.match >= 85 ? "good" : res.match >= 65 ? "near" : "bad"}>
                  <b className="num">{res.match.toFixed(1)}%</b>
                  <span>{describe(r.target, mix)}</span>
                </div>
              </>
            )}
          </div>
        </div>

        <div className={s.side} data-phase={phase}>
          {phase !== "show" && (
            <div className={s.sliders}>
              <Slider
                label="Hue"
                value={mix.h}
                target={target?.h}
                max={360}
                step={1}
                track={[0, 60, 120, 180, 240, 300, 360].map((h) => ({ h, s: Math.max(mix.s, 0.6), b: Math.max(mix.b, 0.75) }))}
                knob={{ h: mix.h, s: Math.max(mix.s, 0.6), b: Math.max(mix.b, 0.75) }}
                disabled={phase !== "mix"}
                onChange={(h) => set({ h })}
              />
              <Slider label="Saturation" value={mix.s} target={target?.s} max={1} step={0.005} track={[{ ...mix, s: 0 }, { ...mix, s: 1 }]} knob={mix} disabled={phase !== "mix"} onChange={(v) => set({ s: v })} />
              <Slider label="Brightness" value={mix.b} target={target?.b} max={1} step={0.005} track={[{ ...mix, b: 0 }, { ...mix, b: 1 }]} knob={mix} disabled={phase !== "mix"} onChange={(v) => set({ b: v })} />
            </div>
          )}
          {phase === "show" && <p className={k.hint}>Look closely. It goes away, and then you mix it back with three sliders.</p>}
          {phase === "mix" && (
            <button type="button" className={`${k.next} ${s.go}`} onClick={submit}>
              Lock in
            </button>
          )}
          {phase === "reveal" && (
            <>
              <button type="button" className={`${k.next} ${s.go}`} onClick={next} ref={focusNoScroll}>
                {last ? "See results" : "Next colour"} →
              </button>
              <p className={k.hint}>
                ΔE {res?.dE.toFixed(1)}
                <span className={s.explain}> · 1–2 is barely visible, 10 is clearly different</span>
                {/* On a low phone the medal is only the number, and what was off is told here. */}
                <span className={s.short}> · {describe(r.target, mix)}</span>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * A slab of exactly one colour, on calm ground. The colour is a drawing, not a background: phones that force dark
 * pages repaint light backgrounds, and here the colour is the whole game. Only its lower edge is a shade deeper.
 */
function Slab({ colour, testId, shown, children }: { colour: Hsb; testId?: string; shown?: boolean; children?: ReactNode }) {
  return (
    <div className={s.slab} data-testid={testId} data-shown={shown || undefined} style={{ "--edge": toCss({ ...colour, b: colour.b * 0.58 }) } as CSSProperties}>
      <svg className={s.face} aria-hidden>
        <rect width="100%" height="100%" fill={toCss(colour)} />
      </svg>
      {children}
    </div>
  );
}

function Slider({
  label,
  value,
  target,
  max,
  step,
  track,
  knob,
  disabled,
  onChange,
}: {
  label: string;
  value: number;
  /** Where the real colour lies, once it is told. */
  target?: number;
  max: number;
  step: number;
  track: Hsb[];
  knob: Hsb;
  disabled: boolean;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <label className={s.slider}>
      <span className={s.name}>{label}</span>
      <span className={s.groove}>
        <svg className={s.paint} aria-hidden>
          <defs>
            <linearGradient id={id}>
              {track.map((c, i) => (
                <stop key={i} offset={i / (track.length - 1)} stopColor={toCss(c)} />
              ))}
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill={`url(#${id})`} />
        </svg>
        <input type="range" min={0} max={max} step={step} value={value} disabled={disabled} onChange={(e) => onChange(Number(e.target.value))} className={s.range} aria-label={label} />
        <svg className={s.knob} viewBox="0 0 44 48" style={{ "--v": value / max } as CSSProperties} aria-hidden>
          <circle cx="22" cy="26" r="20" fill="#261f8c" />
          <circle cx="22" cy="22" r="20" fill="#fff" />
          <circle cx="22" cy="22" r="13.5" fill={toCss(knob)} />
        </svg>
        {target !== undefined && (
          <svg className={s.real} viewBox="0 0 44 48" style={{ "--v": target / max } as CSSProperties} aria-hidden>
            <circle cx="22" cy="22" r="17.5" fill="none" stroke="#5c2a05" strokeWidth="9" />
            <circle cx="22" cy="22" r="17.5" fill="none" stroke="#ffcb3a" strokeWidth="5" />
          </svg>
        )}
      </span>
    </label>
  );
}
