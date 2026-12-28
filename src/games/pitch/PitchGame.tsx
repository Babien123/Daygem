"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { chime, freqOf, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { Glyph, sound, SoundStart } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import { fx } from "@/platform/fx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createPairs, earLabel, finest, LIVES, MAX_PAIRS, nextCents, scoreAnswer, START_CENTS } from "./logic";
import { Peaks } from "./Peaks";
import s from "./Pitch.module.css";

type Phase = "ready" | "play" | "ask" | "reveal" | "over";
const NOTE_S = 0.55;
const GAP_S = 0.22;

const FORK = "M-44 -118a11 11 0 0 1 22 0v128a22 22 0 0 0 44 0v-128a11 11 0 0 1 22 0v130a44 44 0 0 1 -33 42.6v70a11 11 0 0 1 -22 0v-70a44 44 0 0 1 -33 -42.6z";
/** One prong, for the blur around the fork while it rings. */
const PRONG = "M-11 -118a11 11 0 0 1 22 0v126h-22z";

/** The tuning fork from the cover. It rings with every note: its prongs blur and the air around it waves. */
function Fork({ ringing }: { ringing: boolean }) {
  return (
    <g className={s.fork} data-on={ringing || undefined}>
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 33} 0)`}>
          <path d={PRONG} className={s.ghost} style={{ "--d": `${side * 9}px` } as CSSProperties} />
          <path d={PRONG} className={s.ghost} style={{ "--d": `${side * -7}px` } as CSSProperties} />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${side * (24 + i * 13)} ${-104 + i * 7}q${side * (13 + i * 3)} 50 0 ${100 - i * 14}`} className={s.air} style={{ "--i": i } as CSSProperties} />
          ))}
        </g>
      ))}
      <path d={FORK} className={s.steelEdge} transform="translate(0 7)" />
      <path d={FORK} fill="#fff" />
      <path d={FORK} fill="url(#pitch-steel)" stroke="#eaf7ff" strokeWidth={2.5} />
      <path d="M-38 -114v126a38 38 0 0 0 27 35.5v66" className={s.steelShine} />
      <path d="M28 -114v124" className={s.steelShine} opacity={0.75} />
      <circle cy={134} r={16} className={s.steelEdge} />
      <circle cy={128} r={16} fill="#fff" />
      <circle cy={128} r={16} fill="url(#pitch-steel)" stroke="#eaf7ff" strokeWidth={2.5} />
    </g>
  );
}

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
      // The chime is its own sound; the light behind the game hears about it here.
      fx(a.right ? "good" : "bad", a.right ? Math.min(5, streakOf(answersRef.current, (x) => x.right)) : 0);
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
  const lift = showB ? (pair.up ? -1 : 1) * Math.min(88, 26 + Math.sqrt(cents) * 3.6) : 0;
  const best = finest(answers);
  const tone3 = phase === "reveal" && last ? (last.right ? "good" : "bad") : undefined;
  const asked = phase === "ask" || phase === "play";

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={answers.filter((a) => a.right).length}
        label="Heard"
        prompt={
          phase === "over" ? (
            <span className={s.verdict}>
              {earLabel(best)}
              {best !== null && <small>down to {best} cents</small>}
            </span>
          ) : phase === "reveal" && last ? (
            last.right ? (
              <PointsLine points={last.points} parts={[`${last.cents} cents ${pair.up ? "higher" : "lower"}`]} multiplier={1} silent />
            ) : (
              <Miss silent>
                It was {pair.up ? "higher" : "lower"} · {last.cents} cents
              </Miss>
            )
          ) : (
            "Is the second note higher or lower?"
          )
        }
        score={sumPoints(answers)}
        lives={{ left: lives, total: LIVES }}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${sound.frame} ${s.board}`} data-tone={tone3} data-phase={phase} data-answer={pair.up ? "up" : "down"} data-testid="pitch-stage" data-correct={phase === "reveal" ? String(last?.right) : undefined}>
          <Peaks />
          <div className={`${s.hold} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
            <svg viewBox="-190 -160 380 330" preserveAspectRatio="xMidYMax meet" className={s.svg} aria-hidden>
              <defs>
                <linearGradient id="pitch-steel" x1="0" x2="1" y1="0" y2="0">
                  <stop offset="0" stopColor="#4a9cf0" stopOpacity={0} />
                  <stop offset=".34" stopColor="#4a9cf0" stopOpacity={0.3} />
                  <stop offset=".7" stopColor="#4a9cf0" stopOpacity={0.8} />
                  <stop offset="1" stopColor="#3f7be6" />
                </linearGradient>
                <radialGradient id="pitch-one" cx="36%" cy="28%" r="78%">
                  <stop offset="0" stopColor="#ff9ccb" />
                  <stop offset=".36" stopColor="#ff76b6" />
                  <stop offset="1" stopColor="#d32a86" />
                </radialGradient>
                <radialGradient id="pitch-two" cx="36%" cy="28%" r="78%">
                  <stop offset="0" stopColor="#ffcb45" />
                  <stop offset=".36" stopColor="#ffb02e" />
                  <stop offset="1" stopColor="#ea6410" />
                </radialGradient>
              </defs>
              <ellipse cy={156} rx={86} ry={11} className={s.ground} />
              {/* The first note's height, drawn across: what the second is measured against. */}
              <path d="M-122 0H122" className={s.level} data-on={showB || undefined} />
              <Fork ringing={lit !== null} />
              <g transform="translate(-122 0)">
                <g className={s.ball} data-lit={lit === "a" || undefined}>
                  <circle r={36} className={s.ping} />
                  <circle cy={7} r={36} fill="#8c1457" />
                  <circle r={36} fill="url(#pitch-one)" stroke="#ffe1f0" strokeWidth={2.5} />
                  <ellipse cx={-13} cy={-17} rx={10} ry={5.5} fill="#fff" opacity={0.9} transform="rotate(-32 -13 -17)" />
                  <text y={13} className={s.digit}>
                    1
                  </text>
                </g>
              </g>
              <g transform="translate(122 0)">
                <path d={`M0 0V${lift - Math.sign(lift) * 40}`} className={s.gap} data-on={(showB && Math.abs(lift) > 44) || undefined} />
                <g className={s.mover} style={{ transform: `translateY(${lift}px)` }}>
                  <g className={s.ball} data-lit={lit === "b" || undefined}>
                    <circle r={36} className={s.ping} />
                    <circle cy={7} r={36} fill="#8f3a06" />
                    <circle r={36} fill="url(#pitch-two)" stroke="#fff0cc" strokeWidth={2.5} />
                    <ellipse cx={-13} cy={-17} rx={10} ry={5.5} fill="#fff" opacity={0.9} transform="rotate(-32 -13 -17)" />
                    {showB ? (
                      <path d={pair.up ? "M-14 6L0 -9L14 6" : "M-14 -6L0 9L14 -6"} className={s.arrow} />
                    ) : (
                      <text y={13} className={s.digit}>
                        ?
                      </text>
                    )}
                  </g>
                </g>
              </g>
            </svg>
          </div>
          {phase === "reveal" && last?.right && <Spark tone="great" sparks={16} spread={130} />}
          {asked && (
            <span className={`${k.chip} ${s.cents}`}>
              Gap <b>{cents}</b> cents
            </span>
          )}
          {phase === "ready" && <SoundStart title="Tap to listen" note="Sound on. Headphones help." onClick={start} />}
        </div>

        <div>
          <div className={s.buttons}>
            {[true, false].map((up) => (
              <button
                key={up ? "up" : "down"}
                type="button"
                className={`${k.tile} ${s.btn}`}
                style={paint(up ? "pink" : "teal")}
                data-kind={up ? "up" : "down"}
                data-on={(showB && last && pair.up === up) || undefined}
                data-dim={(showB && pair.up !== up) || undefined}
                onPointerDown={(e) => (e.preventDefault(), answer(up))}
                disabled={phase !== "ask"}
              >
                <svg viewBox="0 0 24 24" width={34} height={34} aria-hidden>
                  <path d={up ? "M12 20V5M5 11.5L12 4.5l7 7" : "M12 4v15M5 12.5l7 7l7 -7"} fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {up ? "Higher" : "Lower"}
              </button>
            ))}
          </div>
          <div className={sound.row}>
            <button type="button" className={k.quiet} onClick={() => void playPair()} disabled={phase !== "ask"}>
              <Glyph name="again" size={20} /> Replay
            </button>
          </div>
          <p className={`${k.hint} ${s.hint}`}>
            {phase === "over" ? (
              `${answers.filter((a) => a.right).length} right · ${answers.length - answers.filter((a) => a.right).length} wrong`
            ) : (
              <>
                Every right answer brings the notes closer.<span className={k.keys}> Keys ↑ ↓, R to replay.</span>
              </>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
