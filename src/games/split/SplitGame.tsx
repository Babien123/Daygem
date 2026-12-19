"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createSignals, expectedLanes, type Hit, type HitKind, type Lane, scoreHit, SIGNALS } from "./logic";
import s from "./Split.module.css";

type Phase = "wait" | "lit" | "over";
const KEYS: Record<string, Lane> = { f: "left", F: "left", ArrowLeft: "left", j: "right", J: "right", ArrowRight: "right" };
const LANES: Lane[] = ["left", "right"];

export function SplitGame({ seed, onFinish }: GameViewProps) {
  const signals = useMemo(() => createSignals(seed), [seed]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("wait");
  const [hits, setHits] = useState<Hit[]>([]);
  const [pressed, setPressed] = useState<Lane[]>([]);
  const [flash, setFlash] = useState<{ n: number; kind: HitKind | "early"; pts: number; lanes: Lane[] } | null>(null);
  const hitsRef = useRef<Hit[]>([]);
  const streak = useRef(0);
  const phaseRef = useRef<Phase>("wait");
  const iRef = useRef(0);
  const pressedRef = useRef<Lane[]>([]);
  const litAt = useRef(0);
  const timer = useRef<number | undefined>(undefined);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const flashN = useRef(0);
  const sig = signals[Math.min(i, SIGNALS - 1)]!;

  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const resolve = useCallback(
    (kind: HitKind) => {
      const k = iRef.current;
      const h = scoreHit(kind, performance.now() - litAt.current, streak.current);
      streak.current = kind === "hit" ? streak.current + 1 : 0;
      hitsRef.current = [...hitsRef.current, h];
      setHits(hitsRef.current);
      setFlash({ n: ++flashN.current, kind, pts: h.points, lanes: expectedLanes(signals[k]!) });
      if (kind === "hit") sfx.hit(streak.current - 1);
      else sfx.wrong();
      window.clearTimeout(timer.current);
      if (k + 1 >= SIGNALS) {
        go("over");
        return;
      }
      go("wait");
      iRef.current = k + 1;
      setI(k + 1);
      pressedRef.current = [];
      setPressed([]);
      // eslint-disable-next-line @typescript-eslint/no-use-before-define
      schedule(k + 1);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signals],
  );
  const resolveRef = useRef(resolve);
  resolveRef.current = resolve;

  const schedule = useCallback(
    (k: number, extra = 0) => {
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        litAt.current = performance.now();
        go("lit");
        timer.current = window.setTimeout(() => resolveRef.current("miss"), signals[k]!.windowMs);
      }, signals[k]!.gapMs + extra);
    },
    [signals],
  );

  useEffect(() => {
    gameStart.current = performance.now();
    schedule(0, 700);
    return () => window.clearTimeout(timer.current);
  }, [schedule]);

  useEffect(() => {
    if (phase !== "over") return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = hitsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 1400);
    return () => window.clearTimeout(id);
  }, [phase, onFinish]);

  const press = useCallback(
    (lane: Lane) => {
      const p = phaseRef.current;
      if (p === "over") return;
      if (p === "wait") {
        // Jumping the light breaks the combo, and the light comes a little later.
        streak.current = 0;
        setFlash({ n: ++flashN.current, kind: "early", pts: 0, lanes: [lane] });
        sfx.wrong();
        schedule(iRef.current, 250);
        return;
      }
      const want = expectedLanes(signals[iRef.current]!);
      if (!want.includes(lane) || pressedRef.current.includes(lane)) return resolve("wrong");
      pressedRef.current = [...pressedRef.current, lane];
      setPressed(pressedRef.current);
      if (want.every((l) => pressedRef.current.includes(l))) resolve("hit");
    },
    [resolve, schedule, signals],
  );

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const lane = KEYS[e.key];
      if (!lane || e.repeat) return;
      e.preventDefault();
      press(lane);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [press]);

  const done = hits.length;
  const right = hits.filter((h) => h.kind === "hit").length;
  const lit = phase === "lit" ? (sig.side === "both" ? LANES : [sig.side]) : [];
  const banner = phase === "wait" && sig.flip;
  const prompt =
    phase === "over"
      ? "Done!"
      : flash?.kind === "early" && phase === "wait"
        ? <span className={s.bad}>Too early</span>
        : streak.current >= 3
          ? `${streak.current} in a row`
          : sig.mirror
            ? "Mirror: hit the other lane"
            : "Hit the lane that lights up";

  return (
    <div className={s.game}>
      <GameHud round={Math.min(done + 1, SIGNALS)} rounds={SIGNALS} label="Signal" prompt={prompt} score={sumPoints(hits)} timer={null} />
      <div className={s.rule} data-mirror={sig.mirror || undefined} aria-live="polite">
        <span className={s.ruleDot} />
        {sig.mirror ? "MIRROR · hit the opposite lane" : "NORMAL · hit the same lane"}
      </div>
      <div className={s.arena} data-testid="split-arena" data-phase={phase} data-side={sig.side} data-mirror={sig.mirror ? "true" : "false"} data-mirrored={sig.mirror || undefined}>
        {LANES.map((lane) => {
          const on = lit.includes(lane);
          const fl = flash && flash.n && phase !== "lit" ? flash : null;
          return (
            <button
              key={lane}
              type="button"
              className={s.lane}
              data-lane={lane}
              data-on={on || undefined}
              data-pressed={pressed.includes(lane) || undefined}
              data-result={fl && fl.kind !== "early" && fl.lanes.includes(lane) ? fl.kind : undefined}
              aria-label={`${lane} lane`}
              onPointerDown={(e) => {
                e.preventDefault();
                press(lane);
              }}
              disabled={phase === "over"}
            >
              {fl?.kind === "hit" && fl.lanes.includes(lane) && <Spark key={`sp${hits.length}`} tone="good" sparks={10} spread={60} />}
              {on && <span className={s.orb} key={`o${i}`} />}
              <span className={s.key}>{lane === "left" ? "F" : "J"}</span>
            </button>
          );
        })}
        {banner && (
          <div className={s.banner} key={`b${i}`} data-mirror={sig.mirror || undefined}>
            {sig.mirror ? "MIRROR" : "NORMAL"}
            <small>{sig.mirror ? "Hit the opposite lane" : "Back to the same lane"}</small>
          </div>
        )}
        {flash && flash.kind === "hit" && phase !== "over" && (
          <span className={s.pts} key={`p${flash.n}`}>+{flash.pts}</span>
        )}
        {phase === "over" && (
          <div className={s.banner}>
            {right} / {SIGNALS}
            <small>hits</small>
          </div>
        )}
      </div>
      <p className={s.hint}>Both lanes lit? Hit both. On a keyboard use F and J, or the arrow keys.</p>
    </div>
  );
}
