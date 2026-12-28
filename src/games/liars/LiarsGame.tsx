"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { logicKit as lk, SolveBurst, SpeedClock, useAfter, useElapsed, useSteady, useTight } from "@/games/kit/logic-kit";
import { namedParts } from "@/games/kit/logic-parts";
import { usePerfectPuzzleRun } from "@/games/kit/logic-run";
import { formatTime, type PuzzleScore } from "@/games/kit/logic-score";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { Tool, Tools } from "@/games/kit/Tools";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Face } from "./Face";
import { type Case, createCases, NAMES, parMs, partsOf, scoreCase, statementText, WRONG_COST } from "./logic";
import s from "./Liars.module.css";

/** One colour per name, so a name in a claim matches its person. No green or red: those are the verdicts. */
const HUES: readonly HueId[] = ["violet", "ice", "orange", "teal", "orchid", "blue", "pink"];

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
      wins={run.results.map((r) => r.points > 0)}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

/** Verdict per person: null = not decided yet. */
type Verdict = boolean | null;

function Hearing({ c, round, rounds, total, wins, result, last, onDone, onNext }: { c: Case; round: number; rounds: number; total: number; wins: boolean[]; result?: PuzzleScore; last: boolean; onDone: (r: PuzzleScore) => void; onNext: () => void }) {
  const n = c.cast.length;
  const [verdict, setVerdict] = useState<Verdict[]>(() => Array<Verdict>(n).fill(null));
  const [wrong, setWrong] = useState(0);
  const [shake, setShake] = useState(0);
  const done = !!result;
  const side = useSteady(done);
  const elapsed = useElapsed();
  const canGiveUp = useAfter(120_000);
  // Five people with a lot to say can be taller than a phone: the hint goes first, then the faces and the letters shrink a little.
  const tight = useTight(5, canGiveUp);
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
      onDone(scoreCase(c, true, elapsed(), wrongRef.current));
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
    onDone(scoreCase(c, false, elapsed(), wrongRef.current));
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
  const hue = (who: number) => paint(HUES[c.cast[who]!]!);
  const liars = c.honest.flatMap((h, i) => (h ? [] : [name(i)])).join(", ").replace(/, (\w+)$/, " and $1");
  const marked = verdict.filter((v) => v !== null).length;

  return (
    <div className={s.game} data-testid="liars" data-tight={tight || undefined} data-phase={done ? "done" : "play"} data-honest={c.honest.map((h) => (h ? 1 : 0)).join("")}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Case"
        prompt={result ? <PointsLine points={result.points} parts={namedParts(result, ["wrong verdict", "wrong verdicts"])} multiplier={1} silent={result.solved} missText="Gave up · here's the truth" /> : "Who is lying?"}
        score={total}
        wins={wins}
      />
      <div className={`${k.duo} ${s.duo}`} data-cast={n}>
        <div className={s.wrap}>
          <ol className={s.list} key={shake} data-shake={shake ? true : undefined}>
            {c.says.map((st, i) => {
              const v = verdict[i]!;
              const truth = done ? c.honest[i] : null;
              return (
                <li key={i} className={s.person} data-person={i} data-verdict={v === null ? undefined : v ? "honest" : "liar"} data-truth={truth === null ? undefined : truth ? "honest" : "liar"} style={{ ...hue(i), ["--at" as string]: `${i * 70}ms` }}>
                  <span className={s.who} aria-hidden>
                    <Face who={c.cast[i]!} mood={v === null ? undefined : v ? "honest" : "liar"} />
                    <span className={s.name}>{name(i)}</span>
                  </span>
                  <div className={s.bubble}>
                    <q className={s.quote} aria-label={`${name(i)} says: ${statementText(c, st)}`}>
                      {partsOf(st).map((p, j, all) => {
                        const after = all[j + 1];
                        // The comma or full stop after a name stays with it, or it could open the next line.
                        const mark = typeof after === "string" && /^[,.]/.test(after) ? after[0] : "";
                        if (typeof p !== "string")
                          return (
                            <span key={j} className={s.glued}>
                              <span className={s.chip} style={hue(p.who)}>
                                {name(p.who)}
                              </span>
                              {mark}
                            </span>
                          );
                        return <span key={j}>{j > 0 && /^[,.]/.test(p) ? p.slice(1) : p}</span>;
                      })}
                    </q>
                    <div className={s.choice} role="group" aria-label={`Verdict for ${name(i)}`}>
                      <button type="button" className={s.pick} data-kind="honest" aria-pressed={v === true} disabled={done} onClick={() => set(i, true)} data-testid={`liars-honest-${i}`}>
                        <svg viewBox="0 0 24 24" aria-hidden>
                          <path d="m5 12.5 4.7 4.7L19 7.5" />
                        </svg>
                        Honest
                      </button>
                      <button type="button" className={s.pick} data-kind="liar" aria-pressed={v === false} disabled={done} onClick={() => set(i, false)} data-testid={`liars-liar-${i}`}>
                        <svg viewBox="0 0 24 24" data-fill aria-hidden>
                          <path d="M2 7.5Q12 3.5 22 7.5 21.5 16 17 17.2q-2.9.7-5-2.7-2.1 3.4-5 2.7Q2.5 16 2 7.5Zm3.7 3.7q2.3 1.9 4.6.3-2.2-2-4.6-.3Zm8 .3q2.3 1.6 4.6-.3-2.4-1.7-4.6.3Z" fillRule="evenodd" />
                        </svg>
                        Liar
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
          {tone && (
            <div className={s.burst}>
              <SolveBurst tone={tone} word={tone === "miss" ? "The truth" : "Case closed"} />
            </div>
          )}
        </div>
        <div className={`${lk.side} ${s.side}`} ref={side}>
          <div className={`${lk.facts} ${s.facts}`}>
            <span className={lk.fact}>
              <span className={lk.pips} aria-hidden>
                {verdict.map((v, i) => (
                  <i key={i} data-on={v === null ? undefined : v ? "good" : "over"} />
                ))}
              </span>
              <span>
                <b>{marked}</b> of {n} marked
              </span>
            </span>
            {wrong > 0 && (
              <span className={`${lk.fact} ${s.wrong}`}>
                <span>
                  <b data-testid="liars-wrong">{wrong}</b> wrong
                </span>
              </span>
            )}
          </div>
          <SpeedClock ms={parMs(c)} elapsed={elapsed} stoppedAt={result?.ms} lost={result && !result.solved} />
          {!done ? (
            <>
              <button type="button" className={k.next} onClick={submit} disabled={!ready} data-testid="liars-check">
                {ready ? "Check verdict" : `Mark all ${n}`}
              </button>
              {canGiveUp && (
                <Tools>
                  <Tool icon="flag" onClick={giveUp}>
                    Give up
                  </Tool>
                </Tools>
              )}
              <p className={`${k.hint} ${s.hint}`}>
                {wrong > 0 ? `At least one verdict was wrong. Each try costs ${WRONG_COST}.` : "Honest people only say true things, liars only false ones. Try a guess and see if anyone contradicts themselves."}
              </p>
            </>
          ) : (
            <div className={lk.after}>
              <p className={lk.told}>
                {liars} lied. <span className={s.more}>{result!.solved ? `Solved in ${formatTime(result!.ms)}.` : "Every claim fits only this way."}</span>
              </p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll} data-testid="next">
                {last ? "See results" : "Next case"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
