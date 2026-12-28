"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, HUES, paint } from "@/components/play/palette";
import { audioClock, bass, drum, freqOf, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { MusicNote, sound, SoundStart } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import type { GameViewProps } from "@/platform/types";
import { Concert } from "./Concert";
import { type Answer, beatTimes, createRounds, type Dir, type DriftRound, LIVES, nextChange, REF_BEATS, ROUNDS, scoreAnswer, START_CHANGE, tempoCurve } from "./logic";
import { Snare } from "./Snare";
import s from "./RushDrag.module.css";

type Phase = "ready" | "ref" | "listen" | "result";
const CHOICES: { dir: Dir; word: string; sub: string; hue: HueId; icon: string; keys: string[] }[] = [
  { dir: "drag", word: "Dragging", sub: "slowing down", hue: "indigo", icon: "M11.5 5.5L5 12l6.5 6.5M19 5.5L12.5 12l6.5 6.5", keys: ["1", "arrowleft"] },
  { dir: "steady", word: "Steady", sub: "same tempo", hue: "teal", icon: "M5 8.5h14M5 15.5h14", keys: ["2", "arrowdown"] },
  { dir: "rush", word: "Rushing", sub: "speeding up", hue: "orange", icon: "M5 5.5l6.5 6.5L5 18.5M12.5 5.5l6.5 6.5l-6.5 6.5", keys: ["3", "arrowright"] },
];
const HUE_OF = Object.fromEntries(CHOICES.map((c) => [c.dir, c.hue])) as Record<Dir, HueId>;

/**
 * The beats laid out along a road, as far apart as they sounded: they climb and crowd together when the groove rushes,
 * sink and spread out when it drags. Until you have answered it only shows the reference bar and the three ways on.
 * Drawn to the scale of the reference bar, so nothing in it gives the answer away.
 */
function Road({ round, change, lit, done, shown }: { round: DriftRound; change: number; lit: number; done: number; shown: boolean }) {
  const [box, { w, h }] = useSize();
  const curve = useMemo(() => tempoCurve(round.bpm, round.dir, change), [round, change]);
  const beats = useMemo(() => beatTimes(curve).beats, [curve]);
  const pad = 24;
  const mid = h / 2;
  const amp = Math.max(0, mid - 20);
  const apart = (w - pad * 2) / 14.6;
  const unit = apart / (60_000 / round.bpm);
  const big = Math.min(11, apart * 0.42);
  const small = Math.min(8, apart * 0.34);
  const range = Math.max(change, 6) / 100;
  const dots = beats.map((t, i) => ({ x: pad + t * unit, y: mid - ((curve[i]! / round.bpm - 1) / range) * amp }));
  const from = dots[REF_BEATS - 1]!;
  const end = w - pad;
  return (
    <svg ref={box} className={s.road} viewBox={`0 0 ${w || 1} ${h || 1}`} aria-hidden>
      {w > 0 && (
        <>
          <path d={`M${pad} ${mid}H${from.x}`} className={s.lane} />
          {!shown &&
            CHOICES.map(({ dir }) => {
              const to = mid - (dir === "rush" ? amp : dir === "drag" ? -amp : 0);
              return <path key={dir} d={`M${from.x + 16} ${mid}Q${(from.x + end) / 2} ${mid} ${end} ${to}`} className={s.way} stroke={HUES[HUE_OF[dir]].a} />;
            })}
          {shown && <path d={dots.map((d, i) => `${i ? "L" : "M"}${d.x.toFixed(1)} ${d.y.toFixed(1)}`).join("")} className={s.drive} stroke={HUES[HUE_OF[round.dir]].a} pathLength={1} />}
          {dots.map((d, i) => {
            const ref = i < REF_BEATS;
            if (!ref && !shown) return null;
            return (
              <g key={i} transform={`translate(${d.x.toFixed(1)} ${d.y.toFixed(1)})`}>
                <g className={s.beat} data-on={lit === i || undefined} data-done={(ref ? i < done : true) || undefined} data-new={!ref || undefined} style={{ "--i": i - REF_BEATS } as CSSProperties}>
                  <circle cy={3} r={ref ? big : small} fill="var(--room-lo)" />
                  <circle r={ref ? big : small} fill={ref ? "var(--hero-a)" : HUES[HUE_OF[round.dir]].a} stroke="#fff" strokeWidth={2.5} />
                </g>
              </g>
            );
          })}
        </>
      )}
    </svg>
  );
}

/** The groove for one beat. `k` is the beat number, `len` its length in ms. */
function grooveHits(g: DriftRound["groove"], k: number): { off: number; kind: "kick" | "snare" | "hat" | "clap" }[] {
  const out: { off: number; kind: "kick" | "snare" | "hat" | "clap" }[] = [
    { off: 0, kind: "hat" },
    { off: 0.5, kind: "hat" },
  ];
  const b = k % 4;
  if (g === "four") {
    out.push({ off: 0, kind: "kick" });
    if (b === 1 || b === 3) out.push({ off: 0, kind: "clap" });
  } else if (g === "rock") {
    if (b === 0 || b === 2) out.push({ off: 0, kind: "kick" });
    if (b === 2) out.push({ off: 0.5, kind: "kick" });
    if (b === 1 || b === 3) out.push({ off: 0, kind: "snare" });
  } else {
    if (b === 0) out.push({ off: 0, kind: "kick" }, { off: 0.5, kind: "kick" });
    if (b === 2) out.push({ off: 0, kind: "snare" });
  }
  return out;
}

export function RushDragGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [change, setChange] = useState(START_CHANGE);
  const [results, setResults] = useState<Answer[]>([]);
  const [refBeat, setRefBeat] = useState(-1);
  const resultsRef = useRef<Answer[]>([]);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);
  const sched = useRef(0);
  const r = rounds[index]!;
  const lives = LIVES - results.filter((a) => !a.right).length;

  const stop = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    window.clearInterval(sched.current);
  };
  useEffect(() => stop, []);
  const later = (ms: number, f: () => void) => timers.current.push(window.setTimeout(f, ms));

  const play = useCallback(async (round: DriftRound, ch: number) => {
    const c = await unlockAudio();
    if (!gameStart.current) gameStart.current = performance.now();
    const clock = audioClock(c);
    const cur = tempoCurve(round.bpm, round.dir, ch);
    const { beats } = beatTimes(cur);
    const zero = performance.now() + 250;
    // Flatten into events and feed them to the audio clock a little ahead.
    const events: { t: number; kind: "kick" | "snare" | "hat" | "clap" | "bass" }[] = [];
    beats.forEach((t, k) => {
      const len = 60_000 / cur[k]!;
      for (const h of grooveHits(round.groove, k)) events.push({ t: t + h.off * len, kind: h.kind });
      if (k % 2 === 0) events.push({ t, kind: "bass" });
    });
    events.sort((a, b) => a.t - b.t);
    let i = 0;
    const root = -33 + (round.bpm % 5);
    const tick = () => {
      const until = performance.now() - zero + 300;
      while (i < events.length && events[i]!.t < until) {
        const e = events[i++]!;
        const at = clock.toAudio(zero + e.t);
        if (e.kind === "bass") bass(freqOf(root), { at, dur: 0.22, gain: 0.22 });
        else drum(e.kind, { at, gain: e.kind === "hat" ? 0.5 : 0.85 });
      }
      if (i >= events.length) window.clearInterval(sched.current);
    };
    window.clearInterval(sched.current);
    tick();
    sched.current = window.setInterval(tick, 40);
    setPhase("ref");
    for (let k = 0; k < REF_BEATS; k++) later(250 + beats[k]!, () => setRefBeat(k));
    later(250 + beats[REF_BEATS]!, () => {
      setRefBeat(-1);
      setPhase((p) => (p === "ref" ? "listen" : p));
    });
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const answer = (pick: Dir) => {
    if (phase !== "listen") return;
    stop();
    const a = scoreAnswer(pick, r.dir, change, streakOf(resultsRef.current, (x) => x.right));
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPhase("result");
    const out = resultsRef.current.filter((x) => !x.right).length >= LIVES || index + 1 >= ROUNDS;
    const nc = nextChange(change, a.right);
    later(a.right ? 1700 : 2300, () => {
      if (out) return finish();
      setIndex(index + 1);
      setChange(nc);
      void play(rounds[index + 1]!, nc);
    });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ready" && !e.repeat && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        return void play(r, change);
      }
      const k = e.key.toLowerCase();
      const c = CHOICES.find((x) => x.keys.includes(k));
      if (c) answer(c.dir);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const res = phase === "result" ? results[index] : undefined;
  const endBpm = Math.round(tempoCurve(r.bpm, r.dir, change).at(-1)!);

  return (
    <div className={s.game} data-nofx>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Groove"
        prompt={
          res ? (
            <PointsLine points={res.points} parts={[`${res.base} for a ${res.change}% change`]} multiplier={res.mult} missText={`It was ${r.dir === "steady" ? "steady" : r.dir === "rush" ? "rushing" : "dragging"}`} />
          ) : phase === "ready" ? (
            "Sound on"
          ) : phase === "ref" ? (
            "Feel the tempo…"
          ) : (
            "Faster, slower or steady?"
          )
        }
        score={sumPoints(results)}
        lives={{ left: lives, total: LIVES }}
      />

      <div className={k.duo}>
        <div
          className={`${k.stage} ${sound.frame} ${s.board}`}
          data-tone={res ? (res.right ? "good" : "bad") : undefined}
          data-testid="rushdrag-stage"
          data-dir={r.dir}
          data-phase={phase}
          data-result={res ? (res.right ? "right" : "wrong") : undefined}
        >
          <Concert />
          <div className={`${s.scene} ${sound.wake}`} data-asleep={phase === "ready" || undefined}>
            <Road round={r} change={change} lit={refBeat} done={phase === "ref" ? refBeat + 1 : phase === "ready" ? 0 : REF_BEATS} shown={!!res} />
            <div className={s.drum}>
              <Snare beat={refBeat} resting={phase === "listen"} way={res?.right !== undefined ? r.dir : undefined} />
              {/* The music goes on, but these drift at a pace of their own: only your ears can tell the tempo. */}
              {phase === "listen" && (
                <span className={s.air} aria-hidden>
                  {(["ice", "gold", "violet", "lime", "orange"] as const).map((hue, i) => (
                    <MusicNote key={hue} className={s.float} style={{ ...paint(hue), "--i": i } as CSSProperties} />
                  ))}
                </span>
              )}
            </div>
          </div>
          {res?.right && <Spark tone="great" sparks={16} spread={150} />}
          <span className={`${k.chip} ${s.fact}`}>
            {!res ? (
              <span>
                Change <b>{change}%</b>
              </span>
            ) : r.dir === "steady" ? (
              "Steady all the way"
            ) : (
              <span>
                {r.bpm} → {endBpm} bpm <b>{r.dir === "rush" ? "+" : "−"}{change}%</b>
              </span>
            )}
          </span>
          {phase === "ready" && <SoundStart title="Tap to start the groove" note={`${r.bpm} bpm to begin with`} onClick={() => void play(r, change)} />}
        </div>

        <div>
          <div className={s.choices}>
            {CHOICES.map((c) => {
              const right = !!res && c.dir === r.dir;
              const wrong = !!res && !right && c.dir === res.pick;
              const out = !!res && !right && !wrong;
              return (
                <button
                  key={c.dir}
                  type="button"
                  className={`${k.tile} ${s.choice}`}
                  // Out of play it takes the room's own colour: teal or indigo fading over pink turns grey.
                  style={paint(wrong ? "ruby" : out ? "pink" : c.hue)}
                  data-testid={`rushdrag-${c.dir}`}
                  data-on={right || undefined}
                  data-dim={out || undefined}
                  disabled={phase !== "listen"}
                  onClick={() => answer(c.dir)}
                >
                  <svg viewBox="0 0 24 24" className={s.icon} aria-hidden>
                    <path d={c.icon} />
                  </svg>
                  <span className={s.word}>{c.word}</span>
                  <span className={s.sub}>{c.sub}</span>
                </button>
              );
            })}
          </div>
          <p className={`${k.hint} ${s.hint}`}>
            Answer any time after the first bar. Right answers make the next change smaller and worth more.<span className={k.keys}> Keys 1 2 3 or ← ↓ →.</span>
          </p>
        </div>
      </div>
    </div>
  );
}
