"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Beside } from "@/games/headcount/beside";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { Toy, type ToyColour } from "@/games/pairs/toys";
import type { GameViewProps } from "@/platform/types";
import { type Answer, COLS, createScenes, type Item, ROUNDS, scoreAnswer } from "./logic";
import s from "./Shift.module.css";

type Phase = "ready" | "study" | "blink" | "find" | "result";
const FIND_MS = 9000;
const CHANGE_TEXT = { colour: "changed colour", shape: "changed shape", move: "moved", new: "was new" };

/** The colours of logic.ts, as toys. */
const TOYS: ToyColour[] = ["red", "yellow", "green", "blue", "purple", "pink"];
const Piece = ({ item, className }: { item: Item; className?: string }) => <Toy shape={item.shape === "cross" ? "plus" : item.shape} colour={TOYS[item.color]!} outline className={className} />;

/** Where an item lies, for a board that lies down on a computer and stands up on a phone. */
const slotStyle = (slot: number) => ({ "--at-col": (slot % COLS) + 1, "--at-row": Math.floor(slot / COLS) + 1 }) as CSSProperties;

export function ShiftGame({ seed, onFinish }: GameViewProps) {
  const scenes = useMemo(() => createScenes(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [picked, setPicked] = useState<number | null>(null);
  const [results, setResults] = useState<Answer[]>([]);
  const resultsRef = useRef<Answer[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const sc = scenes[index]!;

  useEffect(() => {
    if (phase === "study") {
      if (!gameStart.current) gameStart.current = performance.now();
      const id = window.setTimeout(() => setPhase("blink"), sc.studyMs);
      return () => window.clearTimeout(id);
    }
    if (phase === "blink") {
      const id = window.setTimeout(() => {
        askedAt.current = performance.now();
        setPhase("find");
      }, 650);
      return () => window.clearTimeout(id);
    }
    if (phase === "find") {
      const id = window.setTimeout(() => answer(null), FIND_MS);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index]);

  const answer = (id: number | null) => {
    if (phase !== "find") return;
    setPicked(id);
    const a = scoreAnswer(id === sc.target, performance.now() - askedAt.current, sc.before.length);
    resultsRef.current = [...resultsRef.current, a];
    setResults(resultsRef.current);
    setPhase("result");
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setIndex(index + 1);
      setPicked(null);
      setPhase("study");
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = resultsRef.current;
    onFinish({ perfect: all.every((a) => a.right), score: sumPoints(all), rounds: all.map(({ quality, points }) => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "result") return;
    const id = window.setTimeout(next, picked === sc.target ? 1100 : 2000);
    return () => window.clearTimeout(id);
  }, [phase, next, picked, sc.target]);

  // The old scene stays until the doors have shut over it, the new one is there when they open.
  const old = phase === "ready" || phase === "study" || phase === "blink";
  const items = old ? sc.before : sc.after;
  const was = phase === "result" ? sc.before.find((x) => x.id === sc.target) : undefined;
  const res = phase === "result" ? results[index] : undefined;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        label="Scene"
        prompt={res ? (res.right ? "Spotted!" : picked === null ? "Out of time" : "Not that one") : phase === "study" ? "Remember the scene" : phase === "find" ? "What changed? Tap it" : phase === "ready" ? "Study, blink, spot" : "Blink"}
        score={sumPoints(results)}
        timer={phase === "study" ? { key: `s${index}`, ms: sc.studyMs, tone: "accent" } : phase === "find" ? { key: `f${index}`, ms: FIND_MS } : null}
      />
      <div className={k.duo}>
        <div className={s.fit}>
          <div className={`${k.stage} ${s.board}`} data-phase={phase} data-testid="shift-board" data-target={sc.target}>
            <div className={s.grid}>
              {was && sc.change === "move" && (
                <span className={s.ghost} style={slotStyle(was.slot)}>
                  <Piece item={was} />
                </span>
              )}
              {items.map((it) => {
                const target = phase === "result" && it.id === sc.target;
                return (
                  <button
                    key={`${old ? "b" : "a"}${index}-${it.id}`}
                    type="button"
                    className={s.item}
                    data-id={it.id}
                    data-state={target ? "target" : phase === "result" && it.id === picked ? "wrong" : undefined}
                    style={slotStyle(it.slot)}
                    disabled={phase !== "find"}
                    onClick={() => answer(it.id)}
                    aria-label={`${it.shape}`}
                  >
                    <Piece item={it} />
                    {/* Missed it: the old look comes back a few times, so you see what changed. */}
                    {target && was && !res?.right && sc.change !== "move" && <Piece item={was} className={s.was} />}
                    {target && res?.right && <Spark tone="great" sparks={14} spread={76} />}
                  </button>
                );
              })}
            </div>
            <span className={s.door} data-side="left" />
            <span className={s.door} data-side="right" />
            <span className={s.seam} />
            {phase === "ready" && (
              <button type="button" className={`${k.next} ${s.start}`} onClick={() => setPhase("study")} ref={focusNoScroll}>
                Show the first scene
              </button>
            )}
          </div>
        </div>
        <Beside
          alone
          hint="One thing changes: a colour, a shape, a position, or something new appears."
          result={res && <PointsLine points={res.points} parts={["150 spotted", `${res.speed} speed`, ...(sc.before.length > 5 ? [`${(sc.before.length - 5) * 10} busy`] : [])]} multiplier={1} missText={`The one in gold ${CHANGE_TEXT[sc.change]}`} />}
        />
      </div>
    </div>
  );
}
