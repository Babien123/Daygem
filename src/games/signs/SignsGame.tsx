"use client";

import type { HueId } from "@/components/play/palette";
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { ComboMeter } from "@/games/kit/Juice";
import { Burst, SprintClock, SprintEnd, useSprint } from "@/games/kit/numbersKit";
import { Orb } from "@/games/kit/Orb";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Attempt, createPuzzles, evaluate, type Op, OPS, scoreSolve, TIME_BY } from "./logic";
import s from "./Signs.module.css";

type Phase = "play" | "wrong" | "right" | "skipped";
const NAMES: Record<Op, string> = { "+": "Plus", "−": "Minus", "×": "Times", "÷": "Divide" };
const HUE: Record<Op, HueId> = { "+": "gold", "−": "teal", "×": "pink", "÷": "violet" };
const KEYS: Record<string, Op> = { "+": "+", "-": "−", "*": "×", x: "×", X: "×", "/": "÷" };

const fmt = (v: number | null) => (v === null ? "nothing" : Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/0+$/, ""));

export function SignsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzles = useMemo(() => createPuzzles(seed, difficulty), [seed, difficulty]);
  const TOTAL = TIME_BY[difficulty];
  const [index, setIndex] = useState(0);
  const [slots, setSlots] = useState<(Op | null)[]>(() => puzzles[0]!.ops.map(() => null));
  const [active, setActive] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  const [tries, setTries] = useState(0);
  const [made, setMade] = useState<number | null>(null);
  const [done, setDone] = useState<Attempt[]>([]);
  const [over, setOver] = useState(false);
  const [burst, setBurst] = useState(0);
  const doneRef = useRef<Attempt[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const p = puzzles[Math.min(index, puzzles.length - 1)]!;

  const sprint = useSprint(TOTAL, () => setOver(true));

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
  }, []);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = doneRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1600);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const advance = useCallback(() => {
    const next = index + 1;
    if (next >= puzzles.length) return setOver(true);
    setIndex(next);
    setSlots(puzzles[next]!.ops.map(() => null));
    setActive(0);
    setTries(0);
    setMade(null);
    setPhase("play");
    shownAt.current = performance.now();
  }, [index, puzzles]);

  // Short pauses to show a right answer, a wrong one or a skip.
  useEffect(() => {
    if (over || phase === "play") return;
    const id = window.setTimeout(
      () => {
        if (phase === "wrong") {
          setSlots(p.ops.map(() => null));
          setActive(0);
          setMade(null);
          setPhase("play");
        } else advance();
      },
      phase === "right" ? 640 : phase === "skipped" ? 1100 : 750,
    );
    return () => window.clearTimeout(id);
  }, [phase, over, p, advance]);

  const record = (a: Attempt) => {
    doneRef.current = [...doneRef.current, a];
    setDone(doneRef.current);
  };

  const put = useCallback(
    (op: Op) => {
      if (over || phase !== "play") return;
      const next = slots.slice();
      next[active] = op;
      setSlots(next);
      sfx.select(OPS.indexOf(op));
      const empty = next.findIndex((x, i) => x === null && i > active);
      const firstEmpty = empty >= 0 ? empty : next.findIndex((x) => x === null);
      if (firstEmpty >= 0) return setActive(firstEmpty);
      const ops = next as Op[];
      const v = evaluate(p.nums, ops);
      if (v !== null && Math.abs(v - p.target) < 1e-9) {
        record(scoreSolve(tries === 0 ? "first" : "retry", performance.now() - shownAt.current, streakOf(doneRef.current, (x) => x.how === "first"), p.ops.length));
        setBurst((b) => b + 1);
        setPhase("right");
      } else {
        setMade(v);
        setTries((t) => t + 1);
        setPhase("wrong");
        sfx.wrong();
      }
    },
    [over, phase, slots, active, p, tries],
  );

  const skip = () => {
    if (over || phase !== "play") return;
    record(scoreSolve("skip", 0, 0, p.ops.length));
    setSlots(p.ops.slice());
    setPhase("skipped");
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const op = KEYS[e.key];
      if (op) {
        e.preventDefault();
        put(op);
      } else if (e.key === "Backspace" && phase === "play") {
        const last = slots.reduce((acc, x, i) => (x !== null ? i : acc), -1);
        if (last >= 0) {
          setSlots((sl) => sl.map((x, i) => (i === last ? null : x)));
          setActive(last);
          sfx.back();
        }
      } else if (e.key === "ArrowLeft") setActive((a) => Math.max(0, a - 1));
      else if (e.key === "ArrowRight") setActive((a) => Math.min(p.ops.length - 1, a + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [put, phase, slots, p.ops.length]);

  const last = done[done.length - 1];
  const streak = streakOf(done, (x) => x.how === "first");
  const solved = done.filter((d) => d.how !== "skip").length;

  return (
    <div className={s.game}>
      <GameHud
        round={solved}
        label="Solved"
        prompt={
          over ? (
            "Time!"
          ) : phase === "right" && last ? (
            <PointsLine points={last.points} parts={last.how === "first" ? [`${70 + 15 * p.ops.length}`, `${last.speed} speed`] : ["half, second try"]} multiplier={last.multiplier} />
          ) : phase === "wrong" ? (
            <Miss silent>That makes {fmt(made)}</Miss>
          ) : phase === "skipped" ? (
            <Miss>Skipped</Miss>
          ) : streak >= 2 ? (
            <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          ) : (
            "Fill in the signs"
          )
        }
        score={sumPoints(done)}
      />
      <SprintClock left={sprint.left} total={TOTAL} />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-testid="signs-stage" data-phase={phase} data-answer={p.ops.join("")} data-shake={phase === "wrong" ? (tries % 2 ? "a" : "b") : undefined}>
          {!over ? (
            <>
              <div className={s.rack} style={{ ["--n" as string]: p.nums.length }} key={`e${index}`}>
                {p.nums.map((n, i) => (
                  <Fragment key={i}>
                    <span className={`${k.tile} ${s.n} num`} data-two={n > 9 || undefined} style={{ ["--i" as string]: i }}>
                      {n}
                    </span>
                    {i < p.ops.length && (
                      <button
                        type="button"
                        className={s.slot}
                        style={{ ["--i" as string]: i }}
                        data-active={(phase === "play" && active === i) || undefined}
                        data-filled={slots[i] !== null || undefined}
                        data-state={phase === "right" ? "right" : phase === "wrong" ? "wrong" : phase === "skipped" ? "shown" : undefined}
                        onClick={() => phase === "play" && setActive(i)}
                        aria-label={`Sign ${i + 1}${slots[i] ? `: ${slots[i]}` : ""}`}
                      >
                        {slots[i] ? (
                          <span key={slots[i]} className={s.ball}>
                            <Orb hue={phase === "wrong" ? "ruby" : phase === "right" ? "green" : HUE[slots[i]!]} label={slots[i]!} />
                          </span>
                        ) : (
                          <span className={s.q}>?</span>
                        )}
                      </button>
                    )}
                  </Fragment>
                ))}
              </div>
              <div className={s.goal} key={`t${index}`} data-right={phase === "right" || undefined}>
                <span className={s.pill}>
                  <i>=</i>
                  <b className="num">{p.target}</b>
                  {phase === "right" && <span className={s.tick}>✓</span>}
                  {phase === "wrong" && (
                    <span key={tries} className={s.made}>
                      not {fmt(made)}
                    </span>
                  )}
                </span>
                <Burst k={burst} big={p.ops.length >= 3} color="#ffc845" />
              </div>
              <p className={s.caption}>{phase === "skipped" ? "This was the only way" : "× and ÷ go before + and −"}</p>
            </>
          ) : (
            <SprintEnd facts={[[solved, "solved"], [done.filter((d) => d.how === "first").length, "first try", "good"]]} />
          )}
        </div>
        <div className={s.side}>
          <div className={s.ops}>
            {OPS.map((op) => (
              <button
                key={op}
                type="button"
                className={s.op}
                data-op={op}
                onPointerDown={(e) => {
                  if (e.pointerType === "mouse" && e.button !== 0) return;
                  e.preventDefault();
                  put(op);
                }}
                onClick={(e) => e.detail === 0 && put(op)}
                disabled={over || phase !== "play"}
                aria-label={NAMES[op]}
              >
                <Orb hue={over ? "blue" : HUE[op]} label={op} />
              </button>
            ))}
          </div>
          <div className={s.foot}>
            <button type="button" className={k.quiet} onClick={skip} disabled={over || phase !== "play"}>
              Skip
            </button>
            <p className={k.hint}>
              Tap a gap to change it.<span className={k.keys}> Keys + − * / and Backspace.</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
