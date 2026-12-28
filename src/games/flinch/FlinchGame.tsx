"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { averageMs, createTries, early, MISS_MS, scoreTap, TRIES, type TryResult } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Flinch.module.css";

type Phase = "red" | "green" | "result";
/** Extra red time at the start of each try, on top of the seeded wait. */
const READY_MS = 600;
const RESULT_MS = 1500;
/** Scale shown under a hit: from the fastest that scores fully to the slowest that scores anything. */
const SCALE_LO = 150;
const SCALE_HI = 550;

function rating(ms: number): { word: string; tier: 1 | 2 | 3 | 4 | 5 } {
  if (ms <= 180) return { word: "Lightning", tier: 5 };
  if (ms <= 230) return { word: "Razor sharp", tier: 4 };
  if (ms <= 280) return { word: "Quick", tier: 3 };
  if (ms <= 350) return { word: "Solid", tier: 2 };
  return { word: "Slow", tier: 1 };
}
const at = (ms: number) => ({ "--at": `${Math.max(0, Math.min(100, ((ms - SCALE_LO) / (SCALE_HI - SCALE_LO)) * 100))}%` }) as CSSProperties;

/** The cover's bolt. White here: the panel is only ever red or green. */
function Bolt() {
  return (
    <svg viewBox="108 18 118 248" aria-hidden>
      <path d="M186,22 L112,160 L150,160 L118,262 L222,116 L176,116 L214,22Z" fill="#fff" stroke="#fff" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  );
}

export function FlinchGame({ seed, onFinish }: GameViewProps) {
  const tries = useMemo(() => createTries(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("red");
  const phaseRef = useRef<Phase>("red");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [results, setResults] = useState<TryResult[]>([]);
  const resultsRef = useRef<TryResult[]>([]);
  const greenAt = useRef(0);
  const timers = useRef<number[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);

  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));

  const settle = useCallback((r: TryResult) => {
    clearTimers();
    if (r.points > 0) sfx.correct(Math.round(r.quality * 5));
    else sfx.wrong();
    resultsRef.current = [...resultsRef.current, r];
    setResults(resultsRef.current);
    go("result");
  }, []);

  // One try: ready → red → green → miss timeout.
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    const t = tries[index]!;
    // Red from the very first frame of the try: no colour change until green,
    // so nothing on screen invites a reflex tap (playtest feedback).
    go("red");
    later(READY_MS + t.waitMs, () => {
      go("green");
      sfx.pop();
      // Start the clock when green is actually on screen.
      requestAnimationFrame(() => {
        greenAt.current = performance.now();
      });
      later(MISS_MS, () => phaseRef.current === "green" && settle(scoreTap(null)));
    });
    return clearTimers;
  }, [index, tries, settle]);

  // After a result, the next try or the end.
  useEffect(() => {
    if (phase !== "result") return;
    const id = window.setTimeout(() => {
      if (index + 1 < TRIES) setIndex(index + 1);
      else if (!finished.current) {
        finished.current = true;
        const all = resultsRef.current;
        onFinish({
          score: sumPoints(all),
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      }
    }, RESULT_MS);
    return () => window.clearTimeout(id);
  }, [phase, index, onFinish]);

  const press = useCallback(() => {
    const p = phaseRef.current;
    if (p === "red") settle(early());
    else if (p === "green") settle(scoreTap(Math.round(performance.now() - greenAt.current)));
  }, [settle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!e.repeat) press();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const last = phase === "result" ? results[results.length - 1] : undefined;
  const avg = averageMs(results);
  const hitsMs = results.filter((r) => r.kind === "hit" && r.ms !== null).map((r) => r.ms!);
  const bestMs = hitsMs.length ? Math.min(...hitsMs) : null;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={TRIES}
        label="Try"
        prompt={phase === "green" ? "Now!" : phase === "result" ? (last?.kind === "hit" ? "Nice" : last?.kind === "early" ? "Too soon" : "Missed it") : "Wait for green"}
        score={sumPoints(results)}
      />

      <div className={s.play}>
        <button
          type="button"
          className={s.panel}
          data-phase={phase}
          data-kind={last?.kind}
          onPointerDown={(e) => {
            e.preventDefault();
            press();
          }}
          aria-label="Reaction panel"
          data-testid="flinch-panel"
        >
          <span className={s.inner} key={`${index}-${phase}`}>
            {phase === "red" && (
              <>
                <span className={s.pause} aria-hidden>
                  <i />
                  <i />
                </span>
                <span className={s.big}>Wait</span>
                <span className={s.small}>Tap the moment it turns green</span>
              </>
            )}
            {phase === "green" && (
              <>
                <span className={s.burst} aria-hidden />
                <span className={s.bolt}>
                  <Bolt />
                </span>
                <span className={s.huge}>Tap!</span>
              </>
            )}
            {phase === "result" && last && (
              <>
                {last.kind === "hit" && last.ms !== null ? (
                  <>
                    <span className={s.rating} data-tier={rating(last.ms).tier}>
                      {rating(last.ms).word}
                    </span>
                    <span className={`${s.huge} num`}>
                      {last.ms}
                      <span className={s.unit}>ms</span>
                    </span>
                    <span className={s.gain}>+{last.points} points</span>
                    <span className={s.scale} aria-hidden>
                      <span className={s.track} />
                      {results.slice(0, -1).map((r, i) => r.kind === "hit" && r.ms !== null && <span key={i} className={s.ghost} style={at(r.ms)} />)}
                      <span className={s.marker} style={at(last.ms)} />
                      <span className={s.tick} style={at(SCALE_LO)}>
                        {SCALE_LO}
                      </span>
                      <span className={s.tick} style={at(300)}>
                        300
                      </span>
                      <span className={s.tick} style={at(SCALE_HI)}>
                        {SCALE_HI}+
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <span className={s.icon} aria-hidden>
                      {last.kind === "early" ? "!" : "…"}
                    </span>
                    <span className={s.big}>{last.kind === "early" ? "Too soon" : "Too slow"}</span>
                    <span className={s.small}>{last.kind === "early" ? "Wait for green before you tap · +0" : "No tap within 1.5 s · +0"}</span>
                  </>
                )}
              </>
            )}
          </span>
        </button>

        <div className={s.side}>
          <div className={s.tries} aria-label="Your tries">
            {Array.from({ length: TRIES }, (_, i) => {
              const r = results[i];
              const best = r?.kind === "hit" && bestMs !== null && r.ms === bestMs && hitsMs.length > 1;
              return (
                <span key={i} className={s.try} data-kind={r?.kind} data-current={(i === index && !r) || undefined}>
                  <span className={s.no}>Try {i + 1}</span>
                  <span className="num">{r ? (r.kind === "hit" ? `${r.ms}` : r.kind === "early" ? "early" : "miss") : "–"}</span>
                  {best && (
                    <svg viewBox="0 0 24 24" className={s.star} aria-label="Best try">
                      <path d="M12 2l2.9 6.4 7 .7-5.300 4.700 1.500 6.900L12 17.100 5.900 20.700l1.500-6.900L2.100 9.100l7-.7z" fill="#fff" />
                    </svg>
                  )}
                </span>
              );
            })}
          </div>
          <div className={s.facts}>
            <span className={k.chip}>
              avg <b>{avg === null ? "–" : `${avg} ms`}</b>
            </span>
            <span className={k.chip}>
              best <b>{bestMs === null ? "–" : `${bestMs} ms`}</b>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
