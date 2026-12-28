"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnswerMap } from "@/games/kit/AnswerMap";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter, Spark } from "@/games/kit/Juice";
import m from "@/games/kit/MapBoard.module.css";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { Scene } from "@/games/kit/Scene";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { flagRatio, flagSrc, preloadFlags } from "./Flag";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import { atlasNameFor } from "./mapName";
import { themeLabel } from "./themes";
import { WavingFlag } from "./WavingFlag";
import s from "./Flags.module.css";

export function FlagsGame({ seed, theme, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, theme), [seed, theme]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  // All ten flags are small; fetch them up front so no round waits for its image.
  useEffect(() => preloadFlags(rounds.map((x) => x.country.c)), [rounds]);

  const pick = useCallback(
    (code: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, code, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [phase, r],
  );
  // The round timer must call the latest pick (see testing notes: a stale closure never fires after round 1).
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    setPhase("ask");
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) return setIndex(index + 1);
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1300 : 2800);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (phase === "ask" && n >= 1 && n <= 4) pick(r.options[n - 1]!.c);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const picked = a?.picked ? r.options.find((o) => o.c === a.picked) : undefined;
  const mapName = a && !a.right ? atlasNameFor(r.country.name) : undefined;
  const streak = streakOf(answers, (x) => x.right);

  return (
    <div className={m.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            "Whose flag is this?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>{a?.picked ? "Wrong" : "Time's up"} · it&apos;s {r.country.name}</Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-correct={a ? a.right : undefined} data-map={mapName ? true : undefined} data-testid="flags-stage" data-answer={r.country.c}>
          <Scene kind="hills" className={s.hills} />
          <span className={s.theme}>
            {themeLabel(theme)}
            <span className={s.tier} role="img" aria-label={`Difficulty ${r.country.t} of 3`}>
              {[1, 2, 3].map((t) => (
                <i key={t} data-on={t <= r.country.t || undefined} />
              ))}
            </span>
          </span>
          <div className={s.pole}>
            <div className={s.hung} key={`f${index}`}>
              <WavingFlag code={r.country.c} label={phase === "reveal" ? `Flag of ${r.country.name}` : "Mystery flag"} gust={!!a?.right} testId="flags-flag" />
            </div>
          </div>
          {mapName && <AnswerMap answer={mapName} className={s.answerMap} testId="flags-answer-map" />}
        </div>

        <div>
          <p className={`${k.hint} ${s.note}`} aria-live="polite">
            {phase === "reveal" && a?.right && <>{r.country.name} it is.</>}
            {phase === "reveal" && picked && !a?.right && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className={s.mini} src={flagSrc(picked.c)} alt="" style={{ aspectRatio: flagRatio(picked.c) }} />
                <span>That one is {picked.name}{r.lookalike.includes(picked.c) ? ", easy to mix up." : "."}</span>
              </>
            )}
            {phase === "reveal" && a && !a.picked && <>Too slow. That was {r.country.name}.</>}
          </p>
          <div className={m.answers} data-column key={`o${index}`}>
            {r.options.map((o, n) => {
              const state = phase === "ask" ? "idle" : o.c === r.country.c ? "answer" : o.c === a?.picked ? "picked" : "dim";
              return (
                <button key={o.c} type="button" className={`${k.option} ${m.answer} ${s.opt}`} data-state={state} data-code={o.c} onClick={() => pick(o.c)} disabled={phase !== "ask"} style={{ animationDelay: `${120 + n * 50}ms` }}>
                  <span className={`${k.keycap} ${m.cap}`}>{n + 1}</span>
                  {o.name}
                  {state === "answer" && a?.right && <Spark tone={a.multiplier >= 1.3 ? "great" : "good"} />}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
