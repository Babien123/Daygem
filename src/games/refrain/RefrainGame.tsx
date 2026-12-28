"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { chime, freqOf, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, Spark, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { sound, SoundStart } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import { fx } from "@/platform/fx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createTune, EAR_ONLY_FROM, earOnly, KEYS, levelPoints, LIVES, MAX_LEVEL, NOTES, noteMs } from "./logic";
import s from "./Refrain.module.css";

type Phase = "ready" | "listen" | "play" | "cleared" | "missed" | "over";
const START_LEVEL = 2;
const KEY_NAMES = ["C", "D", "E", "G", "A"];
const KEY_HUES: HueId[] = ["pink", "amber", "green", "ice", "violet"];

export function RefrainGame({ seed, onFinish }: GameViewProps) {
  const tune = useMemo(() => createTune(seed), [seed]);
  const [level, setLevel] = useState(START_LEVEL);
  const [phase, setPhase] = useState<Phase>("ready");
  const [pos, setPos] = useState(0);
  const [lit, setLit] = useState<{ key: number; n: number; tone: "play" | "tap" | "bad" | "hint" } | null>(null);
  // Which note of the tune is sounding while you listen.
  const [now, setNow] = useState(-1);
  const [cleared, setCleared] = useState<RoundOutcome[]>([]);
  const [strikes, setStrikes] = useState(0);
  const clearedRef = useRef<RoundOutcome[]>([]);
  const timers = useRef<number[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const ear = earOnly(level);
  // Juice: a spray off each right key, a burst on the wrong one, and whether this level was clean.
  const [keyBursts, addKeyBurst] = useBursts(10);
  const levelStrikes = useRef(0);
  const [lastClean, setLastClean] = useState(false);
  const keyX = (key: number) => ((key + 0.5) / KEYS) * 100;

  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));
  useEffect(
    () => () => {
      timers.current.forEach((id) => window.clearTimeout(id));
    },
    [],
  );

  /** Lights a key. Struck keys go dark again by themselves; the one you should have pressed stays lit until the tune starts over. */
  const flash = (key: number, t: "play" | "tap" | "bad" | "hint") => {
    const n = performance.now();
    setLit({ key, n, tone: t });
    if (t !== "hint") later(300, () => setLit((l) => (l?.n === n ? null : l)));
  };

  const playLevel = useCallback(
    async (lv: number) => {
      const ctx = await unlockAudio();
      setPhase("listen");
      setPos(0);
      setLit(null);
      const step = noteMs(lv);
      const lead = 500;
      const t0 = ctx ? ctx.currentTime + lead / 1000 : 0;
      for (let i = 0; i < lv; i++) {
        const key = tune[i]!;
        tone(freqOf(NOTES[key]!), { at: t0 + (i * step) / 1000, dur: (step * 0.9) / 1000, gain: 0.45 });
        later(lead + i * step, () => {
          if (!earOnly(lv)) flash(key, "play");
          setNow(i);
        });
      }
      later(lead + lv * step, () => {
        setLit(null);
        setNow(-1);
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
        addKeyBurst({ x: keyX(key), y: 45, tone: "bad", sparks: 10, spread: 70 });
        levelStrikes.current++;
        chime(false);
        fx("bad");
        const st = strikes + 1;
        setStrikes(st);
        setPhase("missed");
        later(420, () => flash(tune[pos]!, "hint"));
        if (st >= LIVES) later(1400, () => setPhase("over"));
        else later(1700, () => void playLevel(level));
        return;
      }
      flash(key, "tap");
      addKeyBurst({ x: keyX(key), y: 24, tone: "accent", sparks: 8, spread: 64 });
      fx("hit", 1);
      if (pos + 1 < level) return setPos(pos + 1);
      setLastClean(levelStrikes.current === 0);
      levelStrikes.current = 0;
      // Level cleared.
      clearedRef.current = [...clearedRef.current, levelPoints(level)];
      setCleared(clearedRef.current);
      setPhase("cleared");
      later(280, () => {
        chime(true);
        fx("good", Math.min(5, level - START_LEVEL));
      });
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
      if (phase === "ready" && !e.repeat && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        return start();
      }
      const n = Number(e.key);
      if (n >= 1 && n <= KEYS) press(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const best = cleared.length ? START_LEVEL + cleared.length - 1 : 0;
  const praise = lastClean ? (ear ? "Perfect ear!" : "Clean!") : "Nice!";

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={level}
        label="Notes"
        prompt={
          phase === "ready" ? (
            "Listen, then play it back"
          ) : phase === "listen" ? (
            ear ? "Listen… by ear only" : "Listen and watch"
          ) : phase === "play" ? (
            `Your turn · ${pos} of ${level}`
          ) : phase === "cleared" ? (
            <PointsLine points={levelPoints(level).points} parts={[`${level} notes${ear ? " by ear" : ""}`]} multiplier={1} silent />
          ) : phase === "missed" ? (
            <Miss silent>{strikes >= LIVES ? "Out of lives" : "Wrong note · hear it again"}</Miss>
          ) : (
            <span className={s.over}>
              {best ? `${best} notes` : "No tune yet"}
              <small>{best ? "your longest tune" : "better luck next time"}</small>
            </span>
          )
        }
        score={sumPoints(cleared)}
        lives={{ left: LIVES - strikes, total: LIVES }}
      />

      <div className={s.set}>
        <div
          className={`${k.stage} ${sound.frame} ${s.board}`}
          data-tone={phase === "cleared" ? "good" : phase === "missed" ? "bad" : undefined}
          data-phase={phase}
          data-testid="refrain-stage"
          data-seq={tune.slice(0, level).join("")}
        >
          {lit && <span key={lit.n} className={s.beam} data-tone={lit.tone} style={{ ...paint(KEY_HUES[lit.key]!), "--k": lit.key } as CSSProperties} />}
          {/* The tune as you have played it: every right note takes its place, high or low. While you listen to a tune by ear, the lamps only count. */}
          <div className={`${s.tune} ${sound.wake}`} data-asleep={phase === "ready" || undefined} aria-hidden>
            {Array.from({ length: level }, (_, i) => {
              const key = tune[i]!;
              const sounding = phase === "listen" && i === now;
              const played = phase === "cleared" || phase === "over" || ((phase === "play" || phase === "missed") && i < pos);
              const secret = sounding && ear;
              return (
                <span
                  key={i}
                  className={s.note}
                  data-now={sounding || undefined}
                  data-played={played || undefined}
                  data-next={(phase === "play" && i === pos) || undefined}
                  data-wrong={(phase === "missed" && i === pos) || undefined}
                  data-heard={(phase === "listen" && i < now) || undefined}
                  style={{ ...paint(secret ? "indigo" : KEY_HUES[key]!), "--y": secret ? 0.5 : key / (KEYS - 1), "--i": i } as CSSProperties}
                >
                  <i />
                  <b />
                </span>
              );
            })}
          </div>
          {ear && (phase === "listen" || phase === "play") && (
            <span key={level === EAR_ONLY_FROM ? "first" : "ear"} className={`${k.chip} ${s.badge}`} data-first={level === EAR_ONLY_FROM || undefined}>
              {level === EAR_ONLY_FROM ? "Ear only now" : "By ear"} <b>×2</b>
            </span>
          )}
          {phase === "cleared" && (
            <>
              <Spark key={`c${level}`} tone={lastClean && ear ? "great" : "good"} sparks={lastClean ? 18 : 12} spread={lastClean ? 150 : 110} />
              <span className={`${k.chip} ${s.badge}`} data-first>
                {praise}
              </span>
            </>
          )}
          {phase === "ready" && <SoundStart title="Tap to listen" note={`Sound on. From ${EAR_ONLY_FROM} notes, the keys stop lighting up.`} onClick={start} />}
        </div>

        <div className={s.xylophone} data-turn={phase === "play" || undefined} data-testid="refrain-keys">
          {NOTES.map((_, n) => (
            <button
              key={n}
              type="button"
              className={`${k.tile} ${s.key}`}
              style={{ ...paint(lit?.key === n && lit.tone === "bad" ? "ruby" : KEY_HUES[n]!), "--k": n } as CSSProperties}
              data-lit={lit?.key === n ? lit.tone : undefined}
              onPointerDown={(e) => {
                e.preventDefault();
                press(n);
              }}
              disabled={phase !== "play"}
              aria-label={`Key ${n + 1}`}
            >
              {lit?.key === n && <span key={lit.n} className={s.flash} />}
              <span className={s.keyName}>{KEY_NAMES[n]}</span>
            </button>
          ))}
          <Bursts bursts={keyBursts} />
        </div>
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        {ear ? "By ear only now: twice the points per note." : "Each key has its own note."}
        <span className={k.keys}> Keys 1–5 work too.</span>
      </p>
    </div>
  );
}
