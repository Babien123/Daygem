"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chime, freqOf, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createPairs, earLabel, finest, LIVES, MAX_PAIRS, nextCents, scoreAnswer, START_CENTS } from "./logic";
import s from "./Pitch.module.css";

type Phase = "ready" | "play" | "ask" | "reveal" | "over";
const NOTE_S = 0.55;
const GAP_S = 0.22;

export function PitchGame({ seed, onFinish }: GameViewProps) {
  const pairs = useMemo(() => createPairs(seed), [seed]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [cents, setCents] = useState(START_CENTS);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [lit, setLit] = useState<"a" | "b" | null>(null);
  const answersRef = useRef<Answer[]>([]);
  const timers = useRef<number[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const pair = pairs[Math.min(i, pairs.length - 1)]!;
  const lives = LIVES - answers.filter((a) => !a.right).length;

  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);

  const playPair = useCallback(
    async (p = pair, c = cents) => {
      const ctx = await unlockAudio();
      const a = freqOf(p.base);
      const b = freqOf(p.base + ((p.up ? 1 : -1) * c) / 100);
      const t = ctx ? ctx.currentTime + 0.08 : 0;
      tone(a, { at: t, dur: NOTE_S, type: "sine", gain: 0.45 });
      tone(b, { at: t + NOTE_S + GAP_S, dur: NOTE_S, type: "sine", gain: 0.45 });
      setPhase((ph) => (ph === "ask" ? "ask" : "play"));
      setLit("a");
      later(80 + NOTE_S * 1000, () => setLit(null));
      later(80 + (NOTE_S + GAP_S) * 1000, () => {
        setLit("b");
        setPhase((ph) => (ph === "play" ? "ask" : ph));
      });
      later(80 + (2 * NOTE_S + GAP_S) * 1000, () => setLit(null));
    },
    [pair, cents],
  );

  const start = () => {
    gameStart.current = performance.now();
    void playPair();
  };

  const answer = useCallback(
    (up: boolean) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(cents, up === pair.up);
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      chime(a.right);
      setPhase("reveal");
      const livesLeft = LIVES - answersRef.current.filter((x) => !x.right).length;
      const nextC = nextCents(cents, a.right);
      later(1100, () => {
        if (livesLeft <= 0 || i + 1 >= MAX_PAIRS) return setPhase("over");
        setI(i + 1);
        setCents(nextC);
        void playPair(pairs[i + 1]!, nextC);
      });
    },
    [phase, cents, pair, i, pairs, playPair],
  );

  useEffect(() => {
    if (phase !== "over" || finished.current) return;
    const id = window.setTimeout(() => {
      finished.current = true;
      const all = answersRef.current;
      onFinish({ perfect: all.every((a) => a.right),
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 2200);
    return () => window.clearTimeout(id);
  }, [phase, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowUp") answer(true);
      if (e.key === "ArrowDown") answer(false);
      if (e.key.toLowerCase() === "r" && phase === "ask") void playPair();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, phase, playPair]);

  const last = answers[answers.length - 1];
  const showB = phase === "reveal" || phase === "over";
  // Exaggerate the visible gap so small differences still read, but keep the order honest.
  const lift = showB ? (pair.up ? -1 : 1) * Math.min(44, 10 + Math.sqrt(cents) * 2) : 0;
  const best = finest(answers);

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={answers.filter((a) => a.right).length}
        label="Heard"
        prompt={
          phase === "over" ? (
            <span>
              {earLabel(best)}
              {best !== null && <span className={s.dim}> · down to {best} cents</span>}
            </span>
          ) : phase === "reveal" && last ? (
            last.right ? (
              <span className={s.good}>+{last.points} · {last.cents} cents {pair.up ? "higher" : "lower"}</span>
            ) : (
              <span className={s.bad}>It was {pair.up ? "higher" : "lower"} · {last.cents} cents</span>
            )
          ) : phase === "ready" ? (
            "Is the second note higher or lower?"
          ) : (
            <span>
              Gap: <b className="num">{cents}</b> cents
            </span>
          )
        }
        score={sumPoints(answers)}
        timer={null}
      />
      <div className={s.lives} role="img" aria-label={`${lives} lives left`}>
        {Array.from({ length: LIVES }, (_, k) => (
          <span key={k} className={s.life} data-on={k < lives} />
        ))}
      </div>

      <div className={s.stage} data-phase={phase} data-answer={pair.up ? "up" : "down"} data-testid="pitch-stage" data-correct={phase === "reveal" ? String(last?.right) : undefined}>
            {phase === "reveal" && last?.right && <Spark tone="good" sparks={14} spread={90} />}
        {phase === "ready" ? (
          <button type="button" className={s.start} onClick={start}>
            <span className={s.startBig}>Tap to listen</span>
            <span className={s.startSmall}>Sound on · headphones help</span>
          </button>
        ) : (
          <>
            <div className={s.staff} aria-hidden>
              {Array.from({ length: 5 }, (_, k) => (
                <span key={k} />
              ))}
            </div>
            <div className={s.note} data-lit={lit === "a" || undefined}>
              <span className={s.head} />
              <span className={s.lbl}>1</span>
            </div>
            <div className={s.note} data-lit={lit === "b" || undefined} data-shown={showB || undefined} style={{ transform: `translateY(${lift}px)` }}>
              <span className={s.head}>{!showB && "?"}</span>
              <span className={s.lbl}>2</span>
            </div>
          </>
        )}
      </div>

      <div className={s.buttons}>
        <button type="button" className={s.btn} data-kind="up" onPointerDown={(e) => (e.preventDefault(), answer(true))} disabled={phase !== "ask"}>
          ↑ Higher
        </button>
        <button type="button" className={s.btn} data-kind="down" onPointerDown={(e) => (e.preventDefault(), answer(false))} disabled={phase !== "ask"}>
          ↓ Lower
        </button>
      </div>
      <div className={s.footer}>
        <span className={s.hint}>{phase === "over" ? `${answers.filter((a) => a.right).length} right · ${answers.length - answers.filter((a) => a.right).length} wrong` : "Every right answer brings the notes closer. Three misses and you're out. Keys ↑ ↓, R to replay."}</span>
        {phase === "ask" && (
          <button type="button" className={s.ghost} onClick={() => void playPair()}>
            ↻ Replay
          </button>
        )}
      </div>
    </div>
  );
}
