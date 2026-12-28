"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { FIELD_LABEL, shortName } from "./data";
import { type Answer, createShelves, PER_SHELF, SHELVES, type Side, scoreWork, shelfBonus, WORK_MS } from "./logic";
import { Work } from "./Work";
import s from "./Bookshelf.module.css";

type Phase = "ask" | "placed" | "done";
const COVERS: readonly HueId[] = ["ruby", "blue", "green", "violet", "pink", "orchid"];
/** The books that stand on the top shelf for company, where the case is wide enough: colour and height of each. */
const COMPANY: readonly [HueId, number][] = [["ice", 0.72], ["teal", 0.9], ["violet", 0.68], ["orange", 0.84], ["green", 0.62], ["blue", 0.88], ["ruby", 0.74], ["lime", 0.8]];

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

  const whose = work.side === "left" ? sh.left : sh.right;
  let prompt: ReactNode = `${shortName(sh.left)} or ${shortName(sh.right)}?`;
  if (a?.right) prompt = <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />;
  else if (a)
    prompt = (
      <Miss>
        {a.picked ? "Wrong shelf" : "Time's up"} · {whose}
      </Miss>
    );
  else if (phase === "done") prompt = bonus ? <span className={s.good}>Full shelf! +{bonus}</span> : `${mine.filter((x) => x.right).length} of ${PER_SHELF} right`;

  const cover = (i: number) => paint(COVERS[(i + shelfIdx * 5) % COVERS.length]!);
  const company = (from: number) => (
    <span className={s.company} aria-hidden>
      {COMPANY.map((_, i) => COMPANY[(i + from) % COMPANY.length]!).map(([hue, tall], i) => (
        <span key={i} className={s.spine} style={{ ...paint(hue), "--tall": tall } as CSSProperties} />
      ))}
    </span>
  );

  return (
    <div className={s.game} data-testid="bookshelf" data-phase={phase} data-side={phase === "ask" ? work.side : ""}>
      <GameHud round={shelfIdx + 1} rounds={SHELVES} label="Shelf" prompt={prompt} score={score} timer={phase === "ask" ? { key: `w${shelfIdx}-${workIdx}`, ms: WORK_MS } : null} />

      <div className={`${k.stage} ${s.board}`}>
        <div className={s.bay}>
          <span className={s.light} aria-hidden />
          <div className={s.progress} aria-hidden>
            {sh.works.map((_, i) => (
              <span key={i} data-state={i < mine.length ? (mine[i]!.right ? "ok" : "bad") : i === workIdx && phase === "ask" ? "now" : "todo"} />
            ))}
          </div>
          {company(shelfIdx)}
          {phase !== "done" ? (
            <Work
              key={`c${shelfIdx}-${workIdx}`}
              field={sh.field}
              label={FIELD_LABEL[sh.field]}
              title={work.title}
              style={cover(workIdx)}
              to={a ? work.side : undefined}
              wrong={a ? !a.right : false}
              by={a && !a.right ? (whose.length > 18 ? shortName(whose) : whose) : undefined}
            />
          ) : (
            <div key={`d${shelfIdx}`} className={`${k.tile} ${s.done}`} data-tone={bonus ? "good" : undefined}>
              {bonus ? <KnowledgeBurst sparks={18} /> : null}
              <b>{bonus ? "Full shelf!" : "Shelf done"}</b>
              <span className={s.tally} aria-hidden>
                {placed.map((b) => (
                  <span key={b.i} className={s.spine} data-wrong={!b.right || undefined} style={{ ...cover(b.i), "--tall": b.right ? 1 : 0.7, animationDelay: `${180 + b.i * 90}ms` } as CSSProperties} />
                ))}
              </span>
              <span>{shelfIdx + 1 < SHELVES ? `Next: shelf ${shelfIdx + 2} of ${SHELVES}` : "That was the last shelf"}</span>
            </div>
          )}
          {company(shelfIdx + 4)}
          <span className={s.plank} aria-hidden />
        </div>

        <div className={s.cases} key={`s${shelfIdx}`}>
          {(["left", "right"] as const).map((side) => {
            const name = side === "left" ? sh.left : sh.right;
            const flash = !a ? undefined : side === work.side ? (a.right ? "ok" : "here") : side === a.picked ? "bad" : undefined;
            return (
              <button key={side} type="button" className={s.case} data-side={side} data-flash={flash} onClick={() => pick(side)} disabled={phase !== "ask"} aria-label={`${name}'s shelf`}>
                <span className={s.who}>
                  <span className={`${k.keycap} ${s.key}`}>{side === "left" ? "←" : "→"}</span>
                  {name.replace(/\. (?=[A-Z]\.)/g, ".\u00a0")}
                </span>
                <span className={s.rack}>
                  {placed
                    .filter((p) => p.side === side)
                    .map((b) => (
                      <span key={b.title} className={s.spine} data-wrong={!b.right || undefined} style={{ ...cover(b.i), "--tall": (80 + ((b.title.length * 7) % 20)) / 100 } as CSSProperties} title={b.title}>
                        <span>{b.title}</span>
                      </span>
                    ))}
                  {flash === "ok" && <KnowledgeBurst sparks={12} />}
                </span>
                <span className={s.plank} aria-hidden />
              </button>
            );
          })}
        </div>
      </div>

      <p className={`${k.hint} ${s.hint}`}>
        Tap the shelf the work belongs on.<span className={k.keys}> Arrow keys work too.</span>
      </p>
    </div>
  );
}
