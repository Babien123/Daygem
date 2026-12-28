"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { audioClock, drum, type DrumKind, unlockAudio } from "@/games/kit/audio";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { LAYER_HUE, LayerIcon } from "@/games/kit/sound-icons";
import { Bars, Glyph, sound, SoundStart, Speaker } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import { fx } from "@/platform/fx";
import type { GameViewProps } from "@/platform/types";
import { type Answer, createRounds, diffPatterns, emptyPattern, encodePattern, type GrooveRound, type Pattern, ROUNDS, type Row, scoreRound, STEPS, stepMs } from "./logic";
import s from "./Groovebox.module.css";

type Phase = "ready" | "build" | "result";
type Source = "target" | "mine";

const DRUM: Record<Row, { kind: DrumKind; gain: number; name: string; icon: "kick" | "snare" | "hats" | "clap" }> = {
  kick: { kind: "kick", gain: 0.95, name: "Kick", icon: "kick" },
  snare: { kind: "snare", gain: 0.8, name: "Snare", icon: "snare" },
  hat: { kind: "hat", gain: 0.6, name: "Hi-hat", icon: "hats" },
  clap: { kind: "clap", gain: 0.9, name: "Clap", icon: "clap" },
};
const COUNT = ["1", "&", "2", "&", "3", "&", "4", "&"];
/** How far ahead the scheduler books hits, so stopping cuts the loop almost at once. */
const LOOKAHEAD_MS = 140;

export function GrooveboxGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed, difficulty), [seed, difficulty]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [mine, setMine] = useState<Pattern>(emptyPattern);
  const [playing, setPlaying] = useState<Source | null>(null);
  const [step, setStep] = useState(-1);
  const [heard, setHeard] = useState(false);
  const [results, setResults] = useState<Answer[]>([]);
  const mineRef = useRef(mine);
  mineRef.current = mine;
  const raf = useRef(0);
  /** Bumped by every play and stop, so an older loop that is still starting up never runs. */
  const token = useRef(0);
  const roundStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;

  const stop = useCallback(() => {
    token.current++;
    cancelAnimationFrame(raf.current);
    raf.current = 0;
    setPlaying(null);
    setStep(-1);
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  /** Loop a pattern `loops` times with a lookahead scheduler; "mine" reads the grid live, so edits are heard at once. */
  const play = useCallback(
    async (round: GrooveRound, src: Source, loops: number) => {
      cancelAnimationFrame(raf.current);
      const tok = ++token.current;
      const c = await unlockAudio();
      if (tok !== token.current) return;
      if (!gameStart.current) gameStart.current = performance.now();
      const { toAudio } = audioClock(c);
      const st = stepMs(round.bpm);
      const zero = performance.now() + 120;
      const total = loops * STEPS;
      let booked = 0;
      let last = -2;
      setPlaying(src);
      const frame = () => {
        if (tok !== token.current) return;
        const now = performance.now();
        while (booked < total && zero + booked * st < now + LOOKAHEAD_MS) {
          const pat = src === "target" ? round.target : mineRef.current;
          const at = toAudio(zero + booked * st);
          for (const row of round.rows) if (pat[row].includes(booked % STEPS)) drum(DRUM[row].kind, { at, gain: DRUM[row].gain });
          // A faint tick on each beat keeps the count without giving the pattern away.
          if (booked % 2 === 0) drum("rim", { at, gain: booked % STEPS === 0 ? 0.22 : 0.12 });
          booked++;
        }
        const t = now - zero;
        // One full pass of their loop is enough to unlock Check.
        if (src === "target" && t >= STEPS * st) setHeard(true);
        if (t >= total * st) {
          raf.current = 0;
          setPlaying(null);
          setStep(-1);
          return;
        }
        const k2 = t < 0 ? -1 : Math.floor(t / st) % STEPS;
        if (k2 !== last) {
          last = k2;
          setStep(k2);
        }
        raf.current = requestAnimationFrame(frame);
      };
      raf.current = requestAnimationFrame(frame);
    },
    [],
  );

  const listen = () => {
    if (phase === "ready") {
      setPhase("build");
      roundStart.current = performance.now();
    }
    if (playing === "target") return stop();
    void play(r, "target", 2);
  };
  const playMine = () => {
    if (playing === "mine") return stop();
    void play(r, "mine", 4);
  };

  const toggle = (row: Row, st: number) => {
    if (phase !== "build") return;
    const on = mine[row].includes(st);
    fx("tick");
    setMine({ ...mine, [row]: on ? mine[row].filter((x) => x !== st) : [...mine[row], st].sort((a, b) => a - b) });
    if (!on && !playing) void unlockAudio().then(() => drum(DRUM[row].kind, { gain: DRUM[row].gain }));
  };
  const audition = (row: Row) => void unlockAudio().then(() => drum(DRUM[row].kind, { gain: DRUM[row].gain }));

  const diff = useMemo(() => diffPatterns(r.target, mine, r.rows), [r, mine]);
  const anyMine = r.rows.some((row) => mine[row].length > 0);

  const check = () => {
    if (phase !== "build" || !heard || !anyMine) return;
    const a = scoreRound(diff, performance.now() - roundStart.current);
    setResults((xs) => [...xs, a]);
    setPhase("result");
    // Play the real loop once more so you can hear what you missed.
    void play(r, "target", 2);
  };

  const next = () => {
    stop();
    if (index + 1 >= ROUNDS) {
      if (finished.current) return;
      finished.current = true;
      const all = results;
      onFinish({ perfect: all.every((a) => a.perfect), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
      return;
    }
    setIndex(index + 1);
    setMine(emptyPattern());
    setHeard(false);
    setPhase("build");
    roundStart.current = performance.now();
    void play(rounds[index + 1]!, "target", 2);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.target instanceof HTMLButtonElement) return;
      if (e.key === " ") {
        e.preventDefault();
        listen();
      } else if (e.key.toLowerCase() === "m" && phase === "build") playMine();
      else if (e.key === "Enter") phase === "result" ? next() : check();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const prompt = res ? (
    <PointsLine
      points={res.points}
      parts={[`${res.points - res.exact - res.speed} accuracy`, ...(res.perfect ? [`${res.exact} exact`, `${res.speed} speed`] : [])]}
      multiplier={1}
      missText="Not quite. Listen to the real one"
    />
  ) : phase === "ready" ? (
    "Sound on"
  ) : !heard ? (
    "Listen to the loop"
  ) : (
    "Rebuild it on the grid"
  );

  return (
    <div className={s.game} data-nofx data-testid="groovebox">
      <GameHud round={index + 1} rounds={ROUNDS} label="Loop" prompt={prompt} score={sumPoints(results)} />

      <div className={k.duo}>
        <div
          className={`${k.stage} ${sound.frame} ${s.board}`}
          data-tone={res ? (res.perfect ? "good" : res.points > 0 ? "near" : "bad") : undefined}
          data-testid="groovebox-stage"
          data-phase={phase}
          data-pattern={encodePattern(r.target, r.rows)}
          data-heard={heard || undefined}
          data-playing={playing ?? undefined}
          data-result={res ? (res.perfect ? "perfect" : res.points > 0 ? "close" : "miss") : undefined}
        >
          <div className={`${s.machine} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
            <div className={s.top}>
              <div className={s.lcd} data-src={playing ?? undefined}>
                <Bars on={!!playing} count={9} />
                {res ? (
                  <span className={s.summary} aria-live="polite">
                    <b data-k="hit">{diff.hits} right</b>
                    {diff.missed > 0 && <b data-k="missed">{diff.missed} missed</b>}
                    {diff.extra > 0 && <b data-k="extra">{diff.extra} extra</b>}
                  </span>
                ) : (
                  <span className={s.says}>{playing === "target" ? "Their loop" : playing === "mine" ? "Your loop" : `${r.bpm} bpm`}</span>
                )}
              </div>
              {/* They turn a notch with every step. */}
              {[0, 1, 2].map((i) => (
                <span key={i} className={s.knob} aria-hidden>
                  <i style={{ transform: `rotate(${(i - 1) * 40 + Math.max(0, step) * (i === 1 ? -36 : 36)}deg)` }} />
                </span>
              ))}
            </div>

            {/* As long as there is room over the keys, the machine has its loudspeakers there. */}
            {r.rows.length < 3 && <Deck step={step} />}
            <div className={s.grid} data-rows={r.rows.length} style={{ "--rows": r.rows.length } as CSSProperties}>
              <span className={s.head} data-on={step >= 0 || undefined} aria-hidden>
                <i style={{ "--step": Math.max(0, step) } as CSSProperties} />
              </span>
              <span className={s.corner} aria-hidden />
              {COUNT.map((c, st) => (
                <span key={st} className={s.count} data-beat={st % 2 === 0 || undefined} data-now={step === st || undefined}>
                  {c}
                </span>
              ))}
              {r.rows.map((row) => (
                <RowCells key={row} row={row} r={r} mine={mine} step={step} playing={playing} res={!!res} onToggle={toggle} onAudition={audition} disabled={phase !== "build"} />
              ))}
            </div>
          </div>
          {res?.perfect && <Spark tone="great" sparks={18} spread={190} />}
          {phase === "ready" && <SoundStart title="Tap to hear the first loop" note="Then tap the grid to build the same loop. Tap a drum's name to hear it alone." onClick={listen} />}
        </div>

        <div>
          <div className={s.plays}>
            <button type="button" className={`${k.tile} ${s.play}`} data-tone="hero" data-live={playing === "target" || undefined} onClick={listen} disabled={phase === "ready"} data-testid="groovebox-listen">
              {playing === "target" ? <Stop /> : <Glyph name="play" size={26} />}
              {phase === "result" ? "The real one" : "Their loop"}
            </button>
            <button type="button" className={`${k.tile} ${s.play}`} style={paint("teal")} data-live={playing === "mine" || undefined} onClick={playMine} disabled={phase === "ready" || !anyMine} data-testid="groovebox-mine">
              {playing === "mine" ? <Stop /> : <Glyph name="play" size={26} />}
              My loop
            </button>
          </div>
          {phase === "result" ? (
            <button type="button" className={`${k.next} ${s.go}`} ref={focusNoScroll} onClick={next} data-testid="groovebox-next">
              {index + 1 >= ROUNDS ? "See results" : "Next loop"} <span aria-hidden>→</span>
            </button>
          ) : (
            <button type="button" className={`${k.next} ${s.go}`} onClick={check} disabled={phase !== "build" || !heard || !anyMine} data-testid="groovebox-check">
              Check
            </button>
          )}
          <p className={`${k.hint} ${s.hint}`}>
            Tap a drum&apos;s name to hear it alone.<span className={k.keys}> Space plays theirs, M plays yours, Enter checks.</span>
          </p>
        </div>
      </div>
    </div>
  );
}

/** Two loudspeakers with a level meter between them. They only keep time, so they say nothing about the loop. */
function Deck({ step }: { step: number }) {
  const beat = step < 0 ? null : step - (step % 2);
  return (
    <div className={s.deck} data-on={step >= 0 || undefined} aria-hidden>
      <div className={s.grille}>
        <Speaker beat={beat} />
        <span className={s.meter}>
          <i />
          <i />
        </span>
        <Speaker beat={beat} />
      </div>
    </div>
  );
}

const Stop = () => (
  <svg viewBox="0 0 24 24" width={26} height={26} aria-hidden>
    <rect x={5} y={5} width={14} height={14} rx={3.5} fill="currentColor" />
  </svg>
);

function RowCells({
  row,
  r,
  mine,
  step,
  playing,
  res,
  onToggle,
  onAudition,
  disabled,
}: {
  row: Row;
  r: GrooveRound;
  mine: Pattern;
  step: number;
  playing: Source | null;
  res: boolean;
  onToggle: (row: Row, st: number) => void;
  onAudition: (row: Row) => void;
  disabled: boolean;
}) {
  const d = DRUM[row];
  const hue = paint(LAYER_HUE[d.icon]);
  return (
    <>
      <button type="button" className={`${k.tile} ${s.label}`} style={hue} onClick={() => onAudition(row)} aria-label={`Hear the ${d.name.toLowerCase()}`} data-testid={`groovebox-row-${row}`}>
        <LayerIcon layer={d.icon} size={28} />
        <span className={s.labelName}>{d.name}</span>
      </button>
      {Array.from({ length: STEPS }, (_, st) => {
        const on = mine[row].includes(st);
        const want = r.target[row].includes(st);
        const state = res ? (on && want ? "hit" : want ? "missed" : on ? "extra" : undefined) : on ? "on" : undefined;
        // Lit when this cell sounds right now: your own loop, or the real one once it is revealed.
        const sounding = step === st && ((playing === "mine" && on) || (res && playing === "target" && want));
        return (
          <button
            key={st}
            type="button"
            className={s.cell}
            style={state === "extra" ? paint("ruby") : hue}
            data-testid={`groovebox-cell-${row}-${st}`}
            data-state={state}
            data-sounding={sounding || undefined}
            data-beat={st % 2 === 0 || undefined}
            aria-pressed={on}
            aria-label={`${d.name}, step ${st + 1}`}
            disabled={disabled}
            onClick={() => onToggle(row, st)}
          />
        );
      })}
    </>
  );
}
