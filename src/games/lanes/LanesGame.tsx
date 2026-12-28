"use client";

import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { audioClock, bass, drum, freqOf, pad, pluck, tone, unlockAudio } from "@/games/kit/audio";
import { GameHud } from "@/games/kit/GameHud";
import { sound, SoundStart } from "@/games/kit/sound-kit";
import k from "@/games/kit/Stage.module.css";
import { fx as glow } from "@/platform/fx";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { barOutcomes, CATCH_MS, createChart, type Hit, judge, multiplierFor, noteFor, notePoints, rankOf } from "./logic";
import s from "./Lanes.module.css";

type Phase = "ready" | "play" | "done";
const LANE_HUES: HueId[] = ["pink", "gold", "lime", "ice"];
const KEYS4 = [["d", "arrowleft"], ["f", "arrowdown"], ["j", "arrowup"], ["k", "arrowright"]];
const KEYS3 = [["d", "arrowleft"], ["f", "arrowdown"], ["j", "arrowright"]];
/*
 * The road lies back 40 degrees. FAR is how much of it you see and EYE how far away the eye is, both in heights of the
 * field above the hit line. With these a note comes into view at the top of the field, 0.42 as big as at the line.
 */
const FAR = 3;
const EYE = 1.4;
/** How long a note takes from the top of the field to the hit line. */
const FALL_MS = { easy: 1700, normal: 1450, hard: 1250 } as const;
const LEAD_MS = 500;
/** Room under the hit line, for the thumbs. Also --hit in the style sheet. */
const UNDER = 104;
const SECTION_NAMES = ["Warm-up", "Eighths", "Off the beat"];

interface Fx {
  id: number;
  lane: number;
  j: "perfect" | "good" | "miss" | "stray";
}

export function LanesGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const chart = useMemo(() => createChart(seed, difficulty), [seed, difficulty]);
  const keys = chart.lanes === 3 ? KEYS3 : KEYS4;
  const [phase, setPhase] = useState<Phase>("ready");
  const [, setVersion] = useState(0);
  const [fx, setFx] = useState<Fx[]>([]);
  const [press, setPress] = useState<number[]>(() => Array(chart.lanes).fill(0));
  const [count, setCount] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ id: number; text: string } | null>(null);
  const [bar, setBar] = useState(0);
  const [fieldH, setFieldH] = useState(480);

  const hits = useRef(new Map<number, Hit>());
  const combo = useRef(0);
  const maxCombo = useRef(0);
  const score = useRef(0);
  const zero = useRef(0);
  const missPtr = useRef(0);
  const finished = useRef(false);
  const fxId = useRef(0);
  const field = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const beatLight = useRef<HTMLSpanElement>(null);
  const raf = useRef(0);
  const sched = useRef(0);
  const timers = useRef<number[]>([]);

  const fallMs = FALL_MS[difficulty];
  const ahead = fieldH - UNDER;
  const speed = (ahead * FAR) / fallMs; // px of road per ms
  const total = chart.notes.length;
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useLayoutEffect(() => {
    const el = field.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFieldH(el.clientHeight));
    ro.observe(el);
    setFieldH(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  useEffect(
    () => () => {
      cancelAnimationFrame(raf.current);
      window.clearInterval(sched.current);
      timers.current.forEach((t) => window.clearTimeout(t));
    },
    [],
  );

  const pushFx = (lane: number, j: Fx["j"]) => {
    const id = ++fxId.current;
    setFx((list) => [...list.slice(-10), { id, lane, j }]);
    timers.current.push(window.setTimeout(() => setFx((list) => list.filter((f) => f.id !== id)), 600));
  };

  const record = useCallback((note: number, err: number, j: "perfect" | "good" | "miss") => {
    const points = notePoints(j, combo.current);
    hits.current.set(note, { note, j, err, points });
    score.current += points;
    if (j === "miss") {
      if (combo.current >= 8) glow("bad");
      combo.current = 0;
    } else {
      combo.current += 1;
      maxCombo.current = Math.max(maxCombo.current, combo.current);
      glow("hit", j === "perfect" ? 0.55 : 0.3);
      if (combo.current % 8 === 0 && combo.current <= 40) {
        glow("good", 0.5);
        const id = ++fxId.current;
        setBanner({ id, text: `×${multiplierFor(combo.current).toFixed(1)} combo` });
      }
    }
    setVersion((v) => v + 1);
  }, []);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    cancelAnimationFrame(raf.current);
    window.clearInterval(sched.current);
    setPhase("done");
    const all = [...hits.current.values()];
    const acc = all.reduce((a, h) => a + (h.j === "perfect" ? 1 : h.j === "good" ? 0.6 : 0), 0) / Math.max(1, total);
    sfx.finish(acc);
    timers.current.push(
      window.setTimeout(() => {
        onFinish({ score: score.current, rounds: barOutcomes(chart, all), durationMs: Math.round(performance.now() - zero.current) });
      }, 2600),
    );
  }, [chart, onFinish, total]);

  const start = useCallback(async () => {
    if (phase !== "ready") return;
    const c = await unlockAudio();
    const clock = audioClock(c);
    zero.current = performance.now() + LEAD_MS;
    setPhase("play");
    // Audio: schedule everything a little ahead, from a timer (the audio clock does the precise part).
    let di = 0;
    let bi = 0;
    let ci = 0;
    const tick = () => {
      const until = performance.now() - zero.current + 400;
      while (di < chart.drums.length && chart.drums[di]!.t < until) {
        const d = chart.drums[di++]!;
        drum(d.kind, { at: clock.toAudio(zero.current + d.t), gain: d.kind === "hat" ? 0.55 : 0.85 });
      }
      while (bi < chart.bassline.length && chart.bassline[bi]!.t < until) {
        const b = chart.bassline[bi++]!;
        bass(freqOf(b.pitch), { at: clock.toAudio(zero.current + b.t), dur: b.dur, gain: 0.26 });
      }
      while (ci < chart.chords.length && chart.chords[ci]!.t < until) {
        const ch = chart.chords[ci++]!;
        pad(ch.notes.map(freqOf), { at: clock.toAudio(zero.current + ch.t), dur: ch.dur, gain: 0.035 });
      }
    };
    tick();
    sched.current = window.setInterval(tick, 50);
    // Count-in numbers on the first bar.
    ["4", "3", "2", "1"].forEach((n, i) => {
      timers.current.push(window.setTimeout(() => setCount(n), Math.max(0, LEAD_MS + i * chart.beatMs - 30)));
    });
    timers.current.push(window.setTimeout(() => setCount(null), LEAD_MS + 4 * chart.beatMs - 60));

    let lastBar = -1;
    const frame = () => {
      const now = performance.now() - zero.current;
      const y = Math.max(-200, now) * speedRef.current;
      if (track.current) track.current.style.transform = `translate3d(0, ${y}px, 0)`;
      const beat = Math.max(0, now) / chart.beatMs;
      if (beatLight.current) beatLight.current.style.opacity = String(Math.max(0, 1 - (beat % 1) * 2.6));
      if (progress.current) progress.current.style.transform = `scaleX(${Math.min(1, Math.max(0, now / chart.endMs))})`;
      const b = Math.min(chart.bars, Math.max(0, Math.floor(now / (chart.beatMs * 4))));
      if (b !== lastBar) {
        lastBar = b;
        setBar(b);
        const sec = chart.sections.indexOf(b - 1);
        if (sec > 0) setBanner({ id: ++fxId.current, text: SECTION_NAMES[Math.min(2, sec + (difficulty === "hard" ? 1 : 0))]! });
      }
      // Notes that slid past the line unplayed are misses.
      while (missPtr.current < chart.notes.length && chart.notes[missPtr.current]!.t < now - CATCH_MS) {
        const n = chart.notes[missPtr.current++]!;
        if (!hits.current.has(n.i)) {
          record(n.i, CATCH_MS, "miss");
          pushFx(n.lane, "miss");
        }
      }
      if (now >= chart.endMs) return finish();
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, [phase, chart, record, finish, difficulty]);

  const hitLane = useCallback(
    (lane: number, at: number) => {
      if (phase === "ready") return void start();
      if (phase !== "play") return;
      setPress((p) => p.map((x, i) => (i === lane ? x + 1 : x)));
      const t = at - zero.current;
      const idx = noteFor(chart.notes, hits.current, lane, t);
      if (idx < 0) {
        // A tap with nothing to hit breaks the combo, softly.
        tone(freqOf(-21), { dur: 0.08, type: "triangle", gain: 0.08 });
        if (combo.current > 0) {
          combo.current = 0;
          setVersion((v) => v + 1);
        }
        pushFx(lane, "stray");
        return;
      }
      const n = chart.notes[idx]!;
      const err = t - n.t;
      const j = judge(err);
      record(idx, err, j);
      pushFx(lane, j);
      if (j === "miss") tone(freqOf(n.pitch - 13), { dur: 0.14, type: "sawtooth", gain: 0.06 });
      else pluck(freqOf(n.pitch), { dur: n.i === total - 1 ? 1.4 : 0.32, gain: j === "perfect" ? 0.3 : 0.22 });
    },
    [phase, start, chart, record, total],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey) return;
      const key = e.key.toLowerCase();
      if (phase === "ready" && (key === " " || key === "enter")) {
        e.preventDefault();
        return void start();
      }
      const lane = keys.findIndex((ks) => ks.includes(key));
      if (lane >= 0) {
        e.preventDefault();
        hitLane(lane, e.timeStamp || performance.now());
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const all = [...hits.current.values()];
  const perfect = all.filter((h) => h.j === "perfect").length;
  const good = all.filter((h) => h.j === "good").length;
  const miss = all.filter((h) => h.j === "miss").length;
  const acc = (perfect + good * 0.6) / Math.max(1, total);
  const mult = multiplierFor(combo.current);
  const last = fx[fx.length - 1];

  const prompt =
    phase === "ready" ? (
      "Sound on"
    ) : phase === "done" ? (
      rankOf(acc, miss)
    ) : last && last.j !== "stray" ? (
      <span className={s.judge} key={last.id} data-j={last.j}>
        {WORD[last.j]}
      </span>
    ) : (
      "Tap on the line"
    );

  return (
    <div className={s.game} data-nofx>
      <GameHud round={Math.max(1, Math.min(chart.bars, bar))} rounds={chart.bars} label="Bar" prompt={prompt} score={score.current} />
      <div className={s.progress} aria-hidden>
        <span ref={progress} />
      </div>
      <div
        ref={field}
        className={`${k.stage} ${s.field}`}
        data-testid="lanes-field"
        data-phase={phase}
        data-zero={zero.current ? zero.current.toFixed(2) : undefined}
        data-lanes={chart.lanes}
        data-combo={combo.current}
        style={{ "--lanes": chart.lanes, "--far": `${ahead * FAR}px`, "--eye": `${ahead * EYE}px` } as CSSProperties}
      >
        <div className={`${s.road} ${sound.wake}`} data-asleep={phase !== "play" || undefined}>
          <span className={s.sun} aria-hidden />
          <div className={s.plane} aria-hidden>
            <span className={s.surface} />
            {press.map((n, lane) => (
              <span key={`${lane}.${n}`} className={s.beam} data-on={n > 0 || undefined} style={{ "--i": lane, ...paint(LANE_HUES[lane]!) } as CSSProperties} />
            ))}
            <div ref={track} className={s.track}>
              {Array.from({ length: (chart.bars + 2) * 4 }, (_, b) => (
                <span key={`b${b}`} className={s.beatLine} data-bar={b % 4 === 0 || undefined} style={{ bottom: b * chart.beatMs * speed }} />
              ))}
              {chart.notes.map((n) => (
                <span
                  key={n.i}
                  className={s.note}
                  data-lane={n.lane}
                  data-t={n.t.toFixed(1)}
                  data-state={hits.current.get(n.i)?.j}
                  data-last={n.i === total - 1 || undefined}
                  style={{ bottom: n.t * speed, left: `${((n.lane + 0.5) / chart.lanes) * 100}%`, ...paint(LANE_HUES[n.lane]!) }}
                />
              ))}
            </div>
          </div>
          <span className={s.haze} aria-hidden />
          <span className={s.hitLine} aria-hidden>
            <span ref={beatLight} />
          </span>
          <div className={s.pads}>
            {Array.from({ length: chart.lanes }, (_, lane) => (
              <button
                key={lane}
                type="button"
                className={s.lane}
                data-testid={`lanes-lane-${lane}`}
                aria-label={`Lane ${lane + 1}`}
                style={paint(LANE_HUES[lane]!)}
                onPointerDown={(e) => {
                  e.preventDefault();
                  hitLane(lane, e.timeStamp || performance.now());
                }}
              >
                <span className={s.target} key={press[lane]} data-on={press[lane]! > 0 || undefined} />
                <span className={s.key} aria-hidden>
                  {keys[lane]![0]!.toUpperCase()}
                </span>
                {fx
                  .filter((f) => f.lane === lane)
                  .map((f) => (
                    <span key={f.id} className={s.fx} data-j={f.j} aria-hidden>
                      {f.j !== "stray" && f.j !== "miss" && <span className={s.ring} />}
                      {f.j === "perfect" && <Burst />}
                      {f.j !== "stray" && <span className={s.word}>{WORD[f.j]}</span>}
                    </span>
                  ))}
              </button>
            ))}
          </div>
        </div>
        {/* In the corners that the narrowing road leaves free. */}
        {phase === "play" && combo.current >= 4 && (
          <span className={s.combo} aria-hidden>
            <b key={combo.current}>{combo.current}</b>
            combo
          </span>
        )}
        {phase === "play" && mult > 1 && (
          <span className={s.mult} key={mult} aria-hidden>
            ×{mult.toFixed(1)}
          </span>
        )}
        {banner && phase === "play" && (
          <span key={banner.id} className={s.banner} aria-hidden>
            {banner.text}
          </span>
        )}
        {count && (
          <span key={count} className={s.count} aria-hidden>
            {count}
          </span>
        )}
        {phase === "ready" && <SoundStart icon="play" title="Tap to start the song" note={`Hit each note as it crosses the line. ${chart.bpm} bpm, ${chart.lanes} lanes, ${total} notes.`} onClick={() => void start()} />}
        {phase === "done" && (
          <div className={s.end} data-testid="lanes-end">
            <span className={s.endRank}>{rankOf(acc, miss)}</span>
            <span className={s.endAcc}>{Math.round(acc * 100)}%</span>
            <span className={s.tally}>
              <span data-j="perfect">
                <b>{perfect}</b> perfect
              </span>
              <span data-j="good">
                <b>{good}</b> good
              </span>
              <span data-j="miss">
                <b>{miss}</b> missed
              </span>
            </span>
            <span className={k.chip}>
              Best combo <b>{maxCombo.current}</b>
            </span>
          </div>
        )}
      </div>
      <p className={`${k.hint} ${s.hint}`}>
        Hit a lane as its note crosses the line. Perfect is within 50 ms.{" "}
        <span className={k.keys}>
          Keys {keys.map((ks) => ks[0]!.toUpperCase()).join(" ")} or the arrows.
        </span>
      </p>
    </div>
  );
}

const WORD = { perfect: "Perfect", good: "Good", miss: "Miss", stray: "" };

/** Rays of light from a note hit right on the beat. */
function Burst() {
  return (
    <svg className={s.burst} viewBox="-60 -60 120 120">
      {Array.from({ length: 10 }, (_, i) => (
        <path key={i} d={i % 2 ? "M0 -22L4 -40L0 -48L-4 -40Z" : "M0 -22L5 -46L0 -58L-5 -46Z"} transform={`rotate(${i * 36})`} fill="#fff" />
      ))}
      <circle r={20} fill="#fff" />
    </svg>
  );
}
