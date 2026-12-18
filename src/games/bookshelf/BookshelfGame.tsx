"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { FIELD_LABEL, shortName } from "./data";
import { type Answer, createShelves, PER_SHELF, SHELVES, type Side, scoreWork, shelfBonus, WORK_MS } from "./logic";
import s from "./Bookshelf.module.css";

type Phase = "ask" | "placed" | "done";
const SPINES = ["#8f3b3b", "#2f5d7c", "#3f6b48", "#7a5a2e", "#5b4a86", "#8a6d2f", "#2d6a6a", "#7b3f62"];

export function BookshelfGame({ seed, onFinish }: GameViewProps) {
  const shelves = useMemo(() => createShelves(seed), [seed]);
  const [shelfIdx, setShelfIdx] = useState(0);
  const [workIdx, setWorkIdx] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [bonuses, setBonuses] = useState<number[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const bonusRef = useRef<number[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const sh = shelves[shelfIdx]!;
  const work = sh.works[workIdx]!;

  const pick = useCallback(
    (side: Side | null) => {
      if (phase !== "ask") return;
      const a = scoreWork(shelfIdx, work, side, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("placed");
    },
    [phase, shelfIdx, work],
  );
  const pickRef = useRef(pick);
  pickRef.current = pick;

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    // Fold each shelf's bonus into its last work, so the rounds add up to the score.
    const rounds = all.map(({ quality, points }, i): RoundOutcome => {
      const lastOfShelf = (i + 1) % PER_SHELF === 0;
      return { quality, points: points + (lastOfShelf ? (bonusRef.current[Math.floor(i / PER_SHELF)] ?? 0) : 0) };
    });
    onFinish({ score: rounds.reduce((t, r) => t + r.points, 0), rounds, durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  const advance = useCallback(() => {
    if (phase === "placed") {
      if (workIdx + 1 < PER_SHELF) {
        setWorkIdx(workIdx + 1);
        setPhase("ask");
        return;
      }
      const b = shelfBonus(answersRef.current, shelfIdx);
      bonusRef.current = [...bonusRef.current, b];
      setBonuses(bonusRef.current);
      if (b) sfx.solved();
      setPhase("done");
      return;
    }
    if (phase === "done") {
      if (shelfIdx + 1 < SHELVES) {
        setShelfIdx(shelfIdx + 1);
        setWorkIdx(0);
        setPhase("ask");
        sfx.whoosh();
      } else finish();
    }
  }, [phase, workIdx, shelfIdx, finish]);

  // One timer per step: the work's clock while asking, a short beat after placing, a pause between shelves.
  const advanceRef = useRef(advance);
  advanceRef.current = advance;
  useEffect(() => {
    if (phase === "ask") {
      if (shelfIdx === 0 && workIdx === 0) gameStart.current = performance.now();
      shownAt.current = performance.now();
      const id = window.setTimeout(() => pickRef.current(null), WORK_MS);
      return () => window.clearTimeout(id);
    }
    const last = answersRef.current[answersRef.current.length - 1];
    const ms = phase === "placed" ? (last?.right ? 520 : 1300) : 1500;
    const id = window.setTimeout(() => advanceRef.current(), ms);
    return () => window.clearTimeout(id);
  }, [phase, shelfIdx, workIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phase === "ask" && (e.key === "ArrowLeft" || e.key === "1")) pick("left");
      else if (phase === "ask" && (e.key === "ArrowRight" || e.key === "2")) pick("right");
      else if (phase !== "ask" && e.key === "Enter") advance();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, advance]);

  const score = answers.reduce((t, a) => t + a.points, 0) + bonuses.reduce((t, b) => t + b, 0);
  const a = phase === "placed" ? answers[answers.length - 1] : undefined;
  const mine = answers.filter((x) => x.shelf === shelfIdx);
  const placed = sh.works.slice(0, mine.length).map((w, i) => ({ ...w, right: mine[i]!.right, i }));
  const bonus = phase === "done" ? bonuses[shelfIdx] : undefined;

  let prompt: ReactNode = `${shortName(sh.left)} or ${shortName(sh.right)}?`;
  if (a?.right) prompt = <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />;
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        {a.picked ? "Wrong shelf" : "Time's up"} · {work.side === "left" ? sh.left : sh.right}
      </span>
    );
  else if (phase === "done")
    prompt = bonus ? <span className={s.good}>Full shelf! +{bonus}</span> : <span className={s.dim}>Shelf done · {mine.filter((x) => x.right).length} of {PER_SHELF}</span>;

  const flyTo = a ? (a.right ? a.picked : work.side) : null;

  return (
    <div className={s.game} data-testid="bookshelf" data-phase={phase} data-side={phase === "ask" ? work.side : ""}>
      <GameHud round={shelfIdx + 1} rounds={SHELVES} label="Shelf" prompt={prompt} score={score} timer={phase === "ask" ? { key: `w${shelfIdx}-${workIdx}`, ms: WORK_MS } : null} />
      <div className={s.stage}>
        <div className={s.progress} aria-hidden>
          {sh.works.map((_, i) => (
            <span key={i} data-state={i < mine.length ? (mine[i]!.right ? "ok" : "bad") : i === workIdx && phase === "ask" ? "now" : "todo"} />
          ))}
        </div>
        {phase !== "done" ? (
          <div
            key={`c${shelfIdx}-${workIdx}`}
            className={s.card}
            data-field={sh.field}
            data-fly={flyTo ?? undefined}
            data-wrong={a && !a.right ? true : undefined}
          >
            <span className={s.field}>{FIELD_LABEL[sh.field]}</span>
            <span className={s.title}>{work.title}</span>
            {a && !a.right && <span className={s.correction}>by {work.side === "left" ? sh.left : sh.right}</span>}
          </div>
        ) : (
          <div key={`d${shelfIdx}`} className={s.doneCard} data-full={bonus ? true : undefined}>
            {bonus ? <KnowledgeBurst sparks={16} /> : null}
            <span className={s.doneBig}>{bonus ? "Full shelf" : "Shelf done"}</span>
            <span className={s.doneSmall}>{shelfIdx + 1 < SHELVES ? `Next: shelf ${shelfIdx + 2} of ${SHELVES}` : "That's the last shelf"}</span>
          </div>
        )}
      </div>
      <div className={s.shelves} key={`s${shelfIdx}`}>
        {(["left", "right"] as const).map((side) => {
          const name = side === "left" ? sh.left : sh.right;
          const books = placed.filter((p) => p.side === side);
          const hit = a && flyTo === side;
          return (
            <button
              key={side}
              type="button"
              className={s.shelf}
              data-side={side}
              data-flash={hit ? (a!.right ? "ok" : "bad") : undefined}
              onClick={() => pick(side)}
              disabled={phase !== "ask"}
              aria-label={`${name}'s shelf`}
            >
              <span className={s.who}>{name}</span>
              <span className={s.key}>{side === "left" ? "←" : "→"}</span>
              <span className={s.rack}>
                {books.map((b) => (
                  <span
                    key={b.title}
                    className={s.spine}
                    data-wrong={!b.right || undefined}
                    style={{ "--spine": SPINES[(b.i + shelfIdx * 3) % SPINES.length], "--k": (68 + ((b.title.length * 7) % 26)) / 100 } as CSSProperties}
                    title={b.title}
                  />
                ))}
                {hit && a!.right && <KnowledgeBurst color="#c7b66a" sparks={10} />}
              </span>
              <span className={s.plank} aria-hidden />
            </button>
          );
        })}
      </div>
      <p className={s.hint}>Tap the shelf the work belongs on. Arrow keys work too.</p>
    </div>
  );
}
