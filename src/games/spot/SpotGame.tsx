"use client";

import { type PointerEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { Burst, clockStep, ComboChip, FloatGain, SprintClock } from "@/games/kit/observation-fx";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import toys from "@/games/pairs/toys.module.css";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { clearBonus, createScenes, findPoints, H, hitDiff, PENALTY_MS, SCENE_MS, type SceneResult, sceneQuality, SCENES, W } from "./logic";
import { SceneArt } from "./SceneArt";
import s from "./Spot.module.css";

type Phase = "play" | "clear" | "timeout";
interface Mark {
  n: number;
  side: 0 | 1;
  x: number;
  y: number;
  text: string;
  ok: boolean;
}

export function SpotGame({ seed, onFinish }: GameViewProps) {
  const scenes = useMemo(() => createScenes(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  const [found, setFound] = useState<number[]>([]);
  const [results, setResults] = useState<SceneResult[]>([]);
  const [left, setLeft] = useState(SCENE_MS);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [flash, setFlash] = useState<{ text: string; n: number } | null>(null);
  const [streak, setStreak] = useState(0);
  const sceneScore = useRef(0);
  const resultsRef = useRef<SceneResult[]>([]);
  const streakRef = useRef(0);
  const markN = useRef(0);
  const deadline = useRef(0);
  const sceneStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const sc = scenes[index]!;

  const endScene = useCallback(
    (cleared: boolean, foundNow: number[]) => {
      const took = performance.now() - sceneStart.current;
      const bonus = cleared ? clearBonus(took) : 0;
      const res: SceneResult = { found: foundNow.length, total: sc.diffs.length, points: sceneScore.current + bonus, bonus, quality: sceneQuality(foundNow.length, sc.diffs.length, bonus) };
      resultsRef.current = [...resultsRef.current, res];
      setResults(resultsRef.current);
      if (cleared) sfx.solved();
      else {
        sfx.timeUp();
        streakRef.current = 0;
        setStreak(0);
      }
      setPhase(cleared ? "clear" : "timeout");
    },
    [sc.diffs.length],
  );
  const endRef = useRef(endScene);
  useEffect(() => {
    endRef.current = endScene;
  });
  const foundRef = useRef<number[]>([]);

  // The scene clock. Runs only while hunting; a wrong tap pulls the deadline in.
  useEffect(() => {
    if (phase !== "play") return;
    if (!gameStart.current) gameStart.current = performance.now();
    sceneStart.current = performance.now();
    deadline.current = performance.now() + SCENE_MS;
    let raf = 0;
    const tick = () => {
      const t = Math.max(0, deadline.current - performance.now());
      setLeft(clockStep(t));
      if (t <= 0) return endRef.current(false, foundRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, index]);

  const advance = useCallback(() => {
    if (index + 1 < SCENES) {
      setIndex(index + 1);
      setFound([]);
      foundRef.current = [];
      setMarks([]);
      setFlash(null);
      sceneScore.current = 0;
      setLeft(SCENE_MS);
      setPhase("play");
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase === "play") return;
    const id = window.setTimeout(advance, phase === "clear" ? 1700 : 2600);
    return () => window.clearTimeout(id);
  }, [phase, advance]);

  const tap = (side: 0 | 1, e: PointerEvent<SVGSVGElement>) => {
    if (phase !== "play") return;
    e.preventDefault();
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * W;
    const y = ((e.clientY - box.top) / box.height) * H;
    const hit = hitDiff(sc, foundRef.current, x, y);
    const n = ++markN.current;
    if (hit === null) {
      deadline.current -= PENALTY_MS;
      streakRef.current = 0;
      setStreak(0);
      sfx.wrong();
      setFlash({ text: `−${PENALTY_MS / 1000}s`, n });
      setMarks((m) => [...m.slice(-6), { n, side, x, y, text: "−3s", ok: false }]);
      return;
    }
    const { points, mult } = findPoints(streakRef.current);
    streakRef.current += 1;
    setStreak(streakRef.current);
    sceneScore.current += points;
    const d = sc.diffs[hit]!;
    const now = [...foundRef.current, hit];
    foundRef.current = now;
    setFound(now);
    setMarks((m) => [...m.slice(-6), { n, side, x: d.x, y: d.y, text: `+${points}`, ok: true }]);
    if (now.length >= sc.diffs.length) endScene(true, now);
    else sfx.correct(comboLevel(mult));
  };

  const res = phase !== "play" ? results[index] : undefined;
  const total = sumPoints(results) + (phase === "play" ? sceneScore.current : 0);
  const unfound = sc.diffs.map((d, i) => (found.includes(i) ? null : `${d.x},${d.y}`)).filter(Boolean).join(";");

  const picture = (side: 0 | 1) => (
    <div className={`${toys.cream} ${s.photo}`} data-side={side}>
      <div className={s.pic}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className={s.svg}
        onPointerDown={(e) => tap(side, e)}
        data-testid={`spot-pic-${side}`}
        role="img"
        aria-label={side === 0 ? "Left picture" : "Right picture"}
      >
        <SceneArt scene={sc} parts={side === 0 ? sc.left : sc.right} id={`${index}-${side}`} />
        {sc.diffs.map((d, i) =>
          found.includes(i) ? (
            <g key={`f${i}`} className={s.ring}>
              <circle cx={d.x} cy={d.y} r={d.r} pathLength={100} />
              <circle cx={d.x} cy={d.y} r={d.r} pathLength={100} />
            </g>
          ) : phase === "timeout" ? (
            <g key={`m${i}`} className={s.missed}>
              <circle cx={d.x} cy={d.y} r={d.r} />
              <circle cx={d.x} cy={d.y} r={d.r} />
            </g>
          ) : null,
        )}
        {marks
          .filter((m) => !m.ok && m.side === side)
          .map((m) => (
            <g key={m.n} transform={`translate(${m.x} ${m.y})`}>
              <g className={s.cross}>
                <path d="M-5 -5 L5 5 M5 -5 L-5 5" />
                <path d="M-5 -5 L5 5 M5 -5 L-5 5" />
              </g>
            </g>
          ))}
      </svg>
      {marks.map((m) =>
        m.ok ? (
          <Burst key={`b${m.n}`} x={(m.x / W) * 100} y={(m.y / H) * 100} />
        ) : null,
      )}
      {marks
        .filter((m) => m.side === side)
        .map((m) => (
          <FloatGain key={`g${m.n}`} x={Math.min(90, Math.max(10, (m.x / W) * 100))} y={Math.max(14, (m.y / H) * 100)} text={m.text} tone={m.ok ? "big" : "bad"} />
        ))}
      </div>
      {phase === "clear" && <Spark tone="great" sparks={18} spread={190} />}
    </div>
  );

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={SCENES}
        label="Scene"
        prompt={
          res ? (
            phase === "clear" ? (
              <PointsLine points={res.points} parts={[`${res.points - res.bonus} found`, `${res.bonus} clear bonus`]} multiplier={1} silent />
            ) : (
              <Miss silent>
                Time! {res.total - res.found} left, circled
              </Miss>
            )
          ) : streak >= 2 ? (
            <ComboChip streak={streak} mult={comboMultiplier(streak)} />
          ) : (
            "Spot the differences"
          )
        }
        score={total}
      />
      <div className={s.status}>
        <div className={s.dots} aria-label={`${found.length} of ${sc.diffs.length} found`} role="img">
          {sc.diffs.map((_, i) => (
            <span key={i} className={s.dot} data-on={i < found.length || undefined} />
          ))}
        </div>
        <div className={s.clockWrap}>
          <SprintClock left={left} total={SCENE_MS} flash={flash} />
        </div>
      </div>
      <div className={s.area}>
        <div key={index} className={s.pics} data-phase={phase} data-testid="spot-board" data-scene={index} data-diffs={unfound}>
          {picture(0)}
          {picture(1)}
        </div>
      </div>
      <p className={`${k.hint} ${s.hint}`}>Tap a difference in either picture. Wrong taps cost 3 seconds and your combo.</p>
    </div>
  );
}
