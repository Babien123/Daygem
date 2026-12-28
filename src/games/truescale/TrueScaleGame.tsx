"use client";

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { Slab } from "@/games/kit/Slab";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { type Country as CountryShape, formatArea } from "@/games/landmass/logic";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, extentKm, ROUND_MS, ROUNDS, scoreScale, verdict } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./TrueScale.module.css";

type Phase = "size" | "reveal";
const STEPS = 1000;

export function TrueScaleGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("size");
  const phaseRef = useRef<Phase>("size");
  const round = rounds[index]!;
  const [scale, setScale] = useState(round.start);
  const scaleRef = useRef(round.start);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const drag = useRef<{ y: number; x: number; s: number } | null>(null);

  const set = (v: number) => {
    const c = Math.min(round.max, Math.max(round.min, v));
    scaleRef.current = c;
    setScale(c);
  };

  const lockIn = useCallback(() => {
    if (phaseRef.current !== "size") return;
    const a = scoreScale(scaleRef.current);
    answersRef.current = [...answersRef.current, a];
    setAnswers(answersRef.current);
    if (a.quality >= 0.6) sfx.correct(Math.round((a.quality - 0.6) * 12));
    else if (a.quality > 0) sfx.near();
    else sfx.wrong();
    phaseRef.current = "reveal";
    setPhase("reveal");
  }, []);

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    phaseRef.current = "size";
    setPhase("size");
    scaleRef.current = round.start;
    setScale(round.start);
    const id = window.setTimeout(lockIn, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, round, lockIn]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = answersRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (phaseRef.current === "size") lockIn();
        else next();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lockIn, next]);

  // Log slider position ↔ scale
  const lo = Math.log(round.min);
  const hi = Math.log(round.max);
  const toPos = (v: number) => Math.round(((Math.log(v) - lo) / (hi - lo)) * STEPS);
  const fromPos = (p: number) => Math.exp(lo + (p / STEPS) * (hi - lo));

  // Drag on the shape: up or right grows it.
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (phaseRef.current !== "size") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, x: e.clientX, s: scaleRef.current };
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const delta = (d.y - e.clientY + (e.clientX - d.x)) / 220;
    set(d.s * Math.exp(delta));
  };
  const onUp = () => {
    drag.current = null;
  };

  const last = phase === "reveal" ? answers[answers.length - 1] : undefined;
  // Both halves share one km scale, wide enough for the target at its largest.
  const E = Math.max(extentKm(round.ref), extentKm(round.target) * round.max) * 1.04;

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          !last ? (
            <>Make <b className={s.what}>{round.target.name}</b> the right size</>
          ) : last.points > 0 ? (
            <PointsLine silent points={last.points} parts={["for accuracy"]} multiplier={1} />
          ) : (
            <Miss silent>+0 · too far off</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "size" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={`${k.stage} ${s.stage}`} key={`p${index}`}>
        <figure className={s.half}>
          <Drawing E={E}>{(km) => <Country c={round.ref} km={km} hue="gold" />}</Drawing>
          <figcaption className={s.cap}>
            <b>{round.ref.name}</b> {last ? formatArea(round.ref.area) : "true size"}
          </figcaption>
        </figure>

        <figure className={s.half} data-active={!last} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} aria-label={`Resize ${round.target.name}`}>
          <Drawing E={E}>
            {(km) => (
              <>
                <g className={s.guess} style={{ transform: `scale(${scale})` }}>
                  <Country c={round.target} km={km / scale} hue="pink" />
                </g>
                {last ? <path d={round.target.d} transform={`scale(${round.target.unit})`} className={s.truth} /> : <Frame c={round.target} scale={scale} km={km} />}
              </>
            )}
          </Drawing>
          <figcaption className={s.cap}>
            <b>{round.target.name}</b> {last ? formatArea(round.target.area) : "drag to resize"}
          </figcaption>
          {last && (
            <span className={`${m.verdict} ${s.verdict}`} data-tone={Math.abs(last.err) <= 0.1 ? "good" : Math.abs(last.err) <= 0.35 ? "near" : "bad"}>
              {verdict(last.err)}
            </span>
          )}
        </figure>
      </div>

      <div className={s.controls}>
        {last ? (
          <p className={`${k.hint} ${s.fact}`}>
            The dashed line is the real {round.target.name}: {fmtRatio(round.target.area / round.ref.area)} {round.ref.name}.
          </p>
        ) : (
          <div className={s.slide}>
            <span className={s.small} aria-hidden />
            <input type="range" min={0} max={STEPS} value={toPos(scale)} onChange={(e) => set(fromPos(Number(e.target.value)))} className={k.range} style={{ "--v": toPos(scale) / STEPS } as CSSProperties} aria-label={`Size of ${round.target.name}`} />
            <span className={s.large} aria-hidden />
          </div>
        )}
        {last ? (
          <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
            {index + 1 === ROUNDS ? "See results" : "Next"} <span aria-hidden>→</span>
          </button>
        ) : (
          <button type="button" className={k.next} onClick={lockIn}>
            Lock in
          </button>
        )}
      </div>
    </div>
  );
}

/** A square of 2E x 2E km with the country's middle in its own. Its children learn how many km a screen pixel is. */
function Drawing({ E, children }: { E: number; children: (km: number) => ReactNode }) {
  const [ref, size] = useSize();
  return (
    <svg ref={ref} viewBox={`${-E} ${-E} ${E * 2} ${E * 2}`} preserveAspectRatio="xMaxYMid meet" className={s.svg} aria-hidden>
      {children((E * 2) / (Math.min(size.w, size.h) || 240))}
    </svg>
  );
}

function Country({ c, km, hue }: { c: CountryShape; km: number; hue: "gold" | "pink" }) {
  return (
    <g transform={`scale(${c.unit})`}>
      <Slab d={c.d} u={km / c.unit} hue={hue} depth={9} />
    </g>
  );
}

/** The dashed frame with handles round what you are resizing. */
function Frame({ c, scale, km }: { c: CountryShape; scale: number; km: number }) {
  const [x0, y0, x1, y1] = c.box.map((v) => v * c.unit * scale) as [number, number, number, number];
  const air = 12 * km;
  const [l, t, r, b] = [x0 - air, y0 - air, x1 + air, y1 + air];
  const half = 6.5 * km;
  return (
    <g className={s.frame}>
      <path d={`M${l} ${t}H${r}V${b}H${l}Z`} />
      {[[l, t], [r, t], [l, b], [r, b]].map(([x, y], n) => (
        <rect key={n} x={x! - half} y={y! - half} width={half * 2} height={half * 2} rx={3 * km} />
      ))}
    </g>
  );
}

function fmtRatio(r: number): string {
  if (r >= 1.1) return `${r.toFixed(r >= 3 ? 1 : 2)}× the size of`;
  if (r <= 0.9) return `${Math.round(r * 100)}% the size of`;
  return "about the same size as";
}
