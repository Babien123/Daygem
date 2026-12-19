"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chime, freqOf, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, Spark, useBursts } from "@/games/kit/Juice";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createTune, EAR_ONLY_FROM, earOnly, KEYS, levelPoints, LIVES, MAX_LEVEL, NOTES, noteMs } from "./logic";
import s from "./Refrain.module.css";

type Phase = "ready" | "listen" | "play" | "cleared" | "missed" | "over";
const START_LEVEL = 2;
const KEY_NAMES = ["C", "D", "E", "G", "A"];

export function RefrainGame({ seed, onFinish }: GameViewProps) {
  const tune = useMemo(() => createTune(seed), [seed]);
  const [level, setLevel] = useState(START_LEVEL);
  const [phase, setPhase] = useState<Phase>("ready");
  const [pos, setPos] = useState(0);
  const [lit, setLit] = useState<{ key: number; n: number; tone: "play" | "tap" | "bad" | "hint" } | null>(null);
  const [beat, setBeat] = useState(0);
  const [cleared, setCleared] = useState<RoundOutcome[]>([]);
  const [strikes, setStrikes] = useState(0);
  const clearedRef = useRef<RoundOutcome[]>([]);
  const timers = useRef<number[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const ear = earOnly(level);
  // Juice: notes that float off each right key, a burst on the wrong one, and whether this level was clean.
  const [keyBursts, addKeyBurst] = useBursts(10);
  const levelStrikes = useRef(0);
  const [lastClean, setLastClean] = useState(false);
  const keyX = (k: number) => ((k + 0.5) / KEYS) * 100;

  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  const flash = (key: number, t: "play" | "tap" | "bad" | "hint") => setLit({ key, n: performance.now(), tone: t });

  const playLevel = useCallback(
    async (lv: number) => {
      const ctx = await unlockAudio();
      setPhase("listen");
      setPos(0);
      const step = noteMs(lv);
      const lead = 500;
      const t0 = ctx ? ctx.currentTime + lead / 1000 : 0;
      for (let k = 0; k < lv; k++) {
        const key = tune[k]!;
        tone(freqOf(NOTES[key]!), { at: t0 + (k * step) / 1000, dur: (step * 0.9) / 1000, gain: 0.45 });
        later(lead + k * step, () => {
          if (!earOnly(lv)) flash(key, "play");
          setBeat((b) => b + 1);
        });
      }
      later(lead + lv * step, () => {
        setLit(null);
        setPhase("play");
      });
    },
    [tune],
  );

  const start = () => {
    gameStart.current = performance.now();
    void playLevel(START_LEVEL);
  };

  const press = useCallback(
    (key: number) => {
      if (phase !== "play") return;
      tone(freqOf(NOTES[key]!), { dur: 0.42, gain: 0.45 });
      if (tune[pos] !== key) {
        flash(key, "bad");
        addKeyBurst({ x: keyX(key), y: 45, tone: "bad", sparks: 8, spread: 40 });
        levelStrikes.current++;
        chime(false);
        const st = strikes + 1;
        setStrikes(st);
        setPhase("missed");
        later(420, () => flash(tune[pos]!, "hint"));
        if (st >= LIVES) later(1400, () => setPhase("over"));
        else later(1700, () => void playLevel(level));
        return;
      }
      flash(key, "tap");
      addKeyBurst({ x: keyX(key), y: 30, tone: "accent", sparks: 6, spread: 34, label: "♪" });
      if (pos + 1 < level) return setPos(pos + 1);
      setLastClean(levelStrikes.current === 0);
      levelStrikes.current = 0;
      // Level cleared.
      clearedRef.current = [...clearedRef.current, levelPoints(level)];
      setCleared(clearedRef.current);
      setPhase("cleared");
      later(280, () => chime(true));
      if (level >= MAX_LEVEL) later(1200, () => setPhase("over"));
      else
        later(1300, () => {
          setLevel(level + 1);
          void playLevel(level + 1);
        });
    },
    [phase, tune, pos, level, strikes, playLevel],
  );

  useEffect(() => {
    if (phase !== "over" || finished.current) return;
    const id = window.setTimeout(() => {
      finished.current = true;
      const all = clearedRef.current;
      onFinish({ score: sumPoints(all), rounds: all, durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1800);
    return () => window.clearTimeout(id);
  }, [phase, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (k >= 1 && k <= KEYS) press(k - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  const best = cleared.length ? START_LEVEL + cleared.length - 1 : 0;
  const prompt =
    phase === "ready"
      ? "Listen, then play it back"
      : phase === "listen"
        ? ear
          ? "Listen… by ear only"
          : "Listen and watch"
        : phase === "play"
          ? `Your turn · ${pos} of ${level}`
          : phase === "cleared"
            ? `+${levelPoints(level).points} · ${level} notes${ear ? " by ear" : ""}`
            : phase === "missed"
              ? strikes >= LIVES
                ? "Out of lives"
                : "Wrong note · hear it again"
              : `Longest tune: ${best} notes`;

  return (
    <div className={s.game} data-nofx>
      <GameHud round={level} label="Notes" prompt={<span className={phase === "missed" ? s.bad : phase === "cleared" ? s.good : undefined}>{prompt}</span>} score={sumPoints(cleared)} timer={null} />
      <div className={s.lives} role="img" aria-label={`${LIVES - strikes} lives left`} data-ear={ear || undefined}>
        {Array.from({ length: LIVES }, (_, k) => (
          <span key={k} className={s.life} data-on={k < LIVES - strikes} />
        ))}
      </div>

      <div className={s.stage} data-phase={phase} data-testid="refrain-stage" data-seq={tune.slice(0, level).join("")}>
        {phase === "ready" ? (
          <button type="button" className={s.start} onClick={start}>
            <span className={s.startBig}>Tap to listen</span>
            <span className={s.startSmall}>Sound on. From {EAR_ONLY_FROM} notes, the keys stop lighting up.</span>
          </button>
        ) : (
          <div className={s.centre}>
            {phase === "cleared" && (
              <Spark key={`c${level}`} tone={lastClean && ear ? "great" : "good"} sparks={lastClean ? 16 : 10} spread={lastClean ? 110 : 80} />
            )}
            {phase === "listen" && level === EAR_ONLY_FROM && (
              <span className={s.earBadge} key="ear">
                Ear only now · ×2 points
              </span>
            )}
            <div className={s.eq} data-on={phase === "listen" || undefined} aria-hidden key={beat}>
              {Array.from({ length: 9 }, (_, k) => (
                <span key={k} style={{ animationDelay: `${(k * 53) % 240}ms` }} />
              ))}
            </div>
            <span className={s.caption} data-phase={phase}>
              {phase === "listen" ? (ear ? "Listen closely" : "Listen") : phase === "play" ? "Your turn" : phase === "cleared" ? (lastClean ? (ear ? "Perfect ear!" : "Clean!") : "Nice!") : phase === "missed" ? "Not that one" : ""}
            </span>
          </div>
        )}
        <div className={s.progress} aria-hidden>
          {Array.from({ length: level }, (_, k) => (
            <span key={k} data-done={(phase === "play" && k < pos) || phase === "cleared" || undefined} />
          ))}
        </div>
      </div>

      <div className={s.keys} data-testid="refrain-keys">
        <Bursts bursts={keyBursts} />
        {NOTES.map((_, k) => (
          <button
            key={k}
            type="button"
            className={s.key}
            data-k={k}
            data-lit={lit?.key === k ? lit.tone : undefined}
            onPointerDown={(e) => {
              e.preventDefault();
              press(k);
            }}
            disabled={phase !== "play"}
            aria-label={`Key ${k + 1}`}
          >
            {lit?.key === k && <span key={lit.n} className={s.glow} />}
            <span className={s.keyName}>{KEY_NAMES[k]}</span>
          </button>
        ))}
      </div>
      <p className={s.hint}>{ear ? "By ear only now: twice the points per note." : "Each key has its own note. Keys 1–5 work too."}</p>
    </div>
  );
}
