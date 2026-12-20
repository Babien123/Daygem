"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useAfter, useClock } from "@/games/kit/logic-kit";
import { namedParts } from "@/games/kit/logic-parts";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { formatTime, type PuzzleScore } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Case, createCases, NAMES, parMs, partsOf, scoreCase, statementText, WRONG_COST } from "./logic";
import s from "./Liars.module.css";

/** One colour per name, so a name chip matches its person's card. */
const TINTS = ["#c9a2ff", "#7fc4e6", "#f0b45f", "#7fd0a0", "#ff9aa8", "#e6d27f", "#9fb4ff"];

export function LiarsGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const cases = useMemo(() => createCases(seed, difficulty), [seed, difficulty]);
  const run = usePerfectPuzzleRun<PuzzleScore>(cases.length, onFinish);
  return (
    <Hearing
      key={`${seed}:${difficulty}:${run.index}`}
      c={cases[run.index]!}
      round={run.index + 1}
      rounds={cases.length}
      total={run.total}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

/** Verdict per person: null = not decided yet. */
type Verdict = boolean | null;

function Hearing({ c, round, rounds, total, result, last, onDone, onNext }: { c: Case; round: number; rounds: number; total: number; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = c.cast.length;
  const [verdict, setVerdict] = useState<Verdict[]>(() => Array<Verdict>(n).fill(null));
  const [wrong, setWrong] = useState(0);
  const [shake, setShake] = useState(0);
  const done = !!result;
  const clock = useClock(done);
  const canGiveUp = useAfter(120_000);
  const wrongRef = useRef(0);
  const doneRef = useRef(false);
  const ready = verdict.every((v) => v !== null);

  const set = (i: number, v: boolean) => {
    if (doneRef.current) return;
    setVerdict((old) => old.map((x, j) => (j === i ? (x === v ? null : v) : x)));
    sfx.select(v ? 0 : 1);
  };
  const submit = () => {
    if (doneRef.current || !verdict.every((v) => v !== null)) return;
    if (verdict.every((v, i) => v === c.honest[i])) {
      doneRef.current = true;
      sfx.solved();
      onDone(scoreCase(c, true, clock.elapsed(), wrongRef.current));
      return;
    }
    wrongRef.current++;
    setWrong(wrongRef.current);
    setShake(performance.now());
    sfx.wrong();
  };
  const giveUp = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    setVerdict([...c.honest]);
    onDone(scoreCase(c, false, clock.elapsed(), wrongRef.current));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (done && e.key === "Enter") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onNext]);

  const tone = !result ? undefined : !result.solved ? "miss" : result.mistakes ? "good" : "perfect";
  const name = (who: number) => NAMES[c.cast[who]!]!;
  const tint = (who: number) => TINTS[c.cast[who]!]!;

  return (
    <div className={s.game} data-testid="liars" data-phase={done ? "done" : "play"} data-honest={c.honest.map((h) => (h ? 1 : 0)).join("")}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Case"
        prompt={result ? <PointsLine points={result.points} parts={namedParts(result, ["wrong verdict", "wrong verdicts"])} multiplier={1} silent={result.solved} missText="Gave up · here's the truth" /> : "Who is lying?"}
        score={total}
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span>
          Liars <b>{verdict.filter((v) => v === false).length}</b>
        </span>
        {wrong > 0 && (
          <span data-bad>
            Wrong <b data-testid="liars-wrong">{wrong}</b>
          </span>
        )}
      </div>
      <SpeedMeter ms={parMs(c)} frozen={done} />
      <div className={s.wrap}>
        <ol className={s.list} key={shake} data-shake={shake ? true : undefined}>
          {c.says.map((st, i) => {
            const v = verdict[i];
            const truthShown = done ? c.honest[i] : null;
            return (
              <li key={i} className={s.card} data-person={i} data-verdict={v === null ? undefined : v ? "honest" : "liar"} data-truth={truthShown === null ? undefined : truthShown ? "honest" : "liar"} style={{ ["--tint" as string]: tint(i), animationDelay: `${i * 50}ms` }}>
                <span className={s.avatar} aria-hidden>
                  {name(i)[0]}
                </span>
                <div className={s.body}>
                  <span className={s.name}>{name(i)}</span>
                  <q className={s.quote} aria-label={`${name(i)} says: ${statementText(c, st)}`}>
                    {partsOf(st).map((p, j) =>
                      typeof p === "string" ? (
                        <span key={j}>{p}</span>
                      ) : (
                        <span key={j} className={s.chip} style={{ ["--tint" as string]: tint(p.who) }}>
                          {name(p.who)}
                        </span>
                      ),
                    )}
                  </q>
                </div>
                <div className={s.choice} role="group" aria-label={`Verdict for ${name(i)}`}>
                  <button type="button" className={s.pick} data-kind="honest" aria-pressed={v === true} disabled={done} onClick={() => set(i, true)} data-testid={`liars-honest-${i}`}>
                    Honest
                  </button>
                  <button type="button" className={s.pick} data-kind="liar" aria-pressed={v === false} disabled={done} onClick={() => set(i, false)} data-testid={`liars-liar-${i}`}>
                    Liar
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
        {tone && <SolveBurst tone={tone} word={tone === "miss" ? "The truth" : "Case closed"} />}
      </div>
      {!done ? (
        <>
          <div className={k.footer}>
            {canGiveUp ? (
              <button type="button" className={k.ghostBtn} onClick={giveUp}>
                Give up
              </button>
            ) : (
              <span className={k.note}>{wrong > 0 ? "Not quite: at least one verdict is wrong." : `A wrong verdict costs ${WRONG_COST}.`}</span>
            )}
            <button type="button" className={s.check} onClick={submit} disabled={!ready} data-testid="liars-check">
              {ready ? "Check verdict" : `Mark all ${n}`}
            </button>
          </div>
          <p className={k.hint}>Honest people only say true things; liars only false ones. Try a guess, follow where it leads, and see if anyone contradicts themselves.</p>
        </>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>
            {result!.solved ? (
              <>
                Solved in <b>{formatTime(result!.ms)}</b>. Liars: {c.honest.flatMap((h, i) => (h ? [] : [name(i)])).join(", ")}.
              </>
            ) : (
              <>Liars: {c.honest.flatMap((h, i) => (h ? [] : [name(i)])).join(", ")}. Every claim fits only this way.</>
            )}
          </span>
          <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
            {last ? "See results" : "Next case"} →
          </button>
        </div>
      )}
    </div>
  );
}
