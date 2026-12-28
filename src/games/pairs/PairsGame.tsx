"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { boardBonus, createBoards, isSlip, type PairOutcome, scorePair } from "./logic";
import { BigTitle, Toy } from "./toys";
import toys from "./toys.module.css";
import s from "./Pairs.module.css";

type Phase = "intro" | "peek" | "hide" | "play" | "clear" | "timeout" | "over";
type Feedback = { kind: "match"; pair: PairOutcome; key: number } | { kind: "slip" | "explore"; key: number } | null;

const INTRO_MS = 1100;
const HIDE_MS = 650;
const MISMATCH_MS = 800;
const END_MS = 2100;
const OVER_MS = 1300;

export function PairsGame({ seed, onFinish }: GameViewProps) {
  const boards = useMemo(() => createBoards(seed), [seed]);
  const [bi, setBi] = useState(0);
  const board = boards[bi]!;
  const [phase, setPhase] = useState<Phase>("intro");
  const phaseRef = useRef<Phase>("intro");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [up, setUp] = useState<number[]>([]);
  const upRef = useRef<number[]>([]);
  const [matched, setMatched] = useState<boolean[]>(() => board.cards.map(() => false));
  const matchedRef = useRef<boolean[]>(matched);
  const seen = useRef(new Set<number>());
  const [pairs, setPairs] = useState<PairOutcome[]>([]);
  const pairsRef = useRef<PairOutcome[]>([]);
  const missRounds = useRef<RoundOutcome[]>([]);
  const [bonuses, setBonuses] = useState<number[]>([]);
  const [lastBonus, setLastBonus] = useState<ReturnType<typeof boardBonus> | null>(null);
  const streak = useRef(0);
  const slips = useRef(0);
  const slipsSinceLast = useRef(0);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [burst, setBurst] = useState<{ cards: number[]; key: number } | null>(null);
  /** Symbols found on this board, in the order you found them: they line up in the tray. */
  const [tray, setTray] = useState<number[]>([]);
  const [wrongPair, setWrongPair] = useState<number[]>([]);
  const pending = useRef<number | undefined>(undefined);
  const playStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const fbKey = useRef(0);

  const setUpBoth = (v: number[]) => {
    upRef.current = v;
    setUp(v);
  };

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const endBoard = useCallback(
    (cleared: boolean) => {
      if (phaseRef.current !== "play") return;
      window.clearTimeout(pending.current);
      const left = board.timeMs - (performance.now() - playStart.current);
      const bonus = boardBonus(board, left, slips.current, cleared);
      setLastBonus(bonus);
      if (cleared) {
        setBonuses((b) => [...b, bonus.total]);
        sfx.solved();
      } else {
        sfx.timeUp();
        const remaining = matchedRef.current.filter((m) => !m).length / 2;
        for (let n = 0; n < remaining; n++) missRounds.current.push({ quality: 0, points: 0 });
      }
      setUpBoth([]);
      go(cleared ? "clear" : "timeout");
    },
    [board],
  );
  const endRef = useRef(endBoard);
  endRef.current = endBoard;

  // The timed parts of a board.
  useEffect(() => {
    let ms = 0;
    let next: () => void = () => {};
    if (phase === "intro") {
      ms = INTRO_MS;
      next = () => {
        sfx.whoosh();
        go("peek");
      };
    } else if (phase === "peek") {
      ms = board.peekMs;
      next = () => {
        sfx.flip();
        go("hide");
      };
    } else if (phase === "hide") {
      ms = HIDE_MS;
      next = () => {
        playStart.current = performance.now();
        go("play");
      };
    } else if (phase === "play") {
      ms = board.timeMs;
      next = () => endRef.current(false);
    } else if (phase === "clear" || phase === "timeout") {
      ms = END_MS;
      next = () => {
        if (bi + 1 >= boards.length) return go("over");
        const nb = boards[bi + 1]!;
        const fresh = nb.cards.map(() => false);
        matchedRef.current = fresh;
        setMatched(fresh);
        seen.current = new Set();
        slips.current = 0;
        slipsSinceLast.current = 0;
        setFeedback(null);
        setBurst(null);
        setTray([]);
        setWrongPair([]);
        setBi(bi + 1);
        go("intro");
      };
    } else if (phase === "over") {
      ms = OVER_MS;
      next = () => {
        if (finished.current) return;
        finished.current = true;
        const rounds = [...pairsRef.current.map(({ quality, points }) => ({ quality, points })), ...missRounds.current];
        onFinish({
          score: sumPoints(pairsRef.current) + bonusesRef.current.reduce((a, b) => a + b, 0),
          rounds,
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      };
    } else return;
    const id = window.setTimeout(next, ms);
    return () => window.clearTimeout(id);
  }, [phase, bi, board, boards, onFinish]);

  const bonusesRef = useRef<number[]>([]);
  bonusesRef.current = bonuses;

  const flipDown = useCallback(() => {
    window.clearTimeout(pending.current);
    pending.current = undefined;
    setWrongPair([]);
    setUpBoth([]);
  }, []);

  const tap = useCallback(
    (i: number) => {
      if (phaseRef.current !== "play" || matchedRef.current[i]) return;
      let cur = upRef.current;
      if (cur.length === 2) {
        // Still showing a miss: tapping on turns those back at once.
        flipDown();
        cur = [];
      }
      if (cur.includes(i)) return;
      sfx.flip();
      if (cur.length === 0) {
        setUpBoth([i]);
        return;
      }
      const first = cur[0]!;
      const pair = [first, i];
      setUpBoth(pair);
      const key = ++fbKey.current;
      if (board.cards[first] === board.cards[i]) {
        const out = scorePair(streak.current, slipsSinceLast.current);
        streak.current += 1;
        slipsSinceLast.current = 0;
        pairsRef.current = [...pairsRef.current, out];
        setPairs(pairsRef.current);
        const m = matchedRef.current.slice();
        m[first] = true;
        m[i] = true;
        matchedRef.current = m;
        setMatched(m);
        setUpBoth([]);
        setFeedback({ kind: "match", pair: out, key });
        setBurst({ cards: pair, key });
        setTray((list) => [...list, board.cards[i]!]);
        seen.current.add(first).add(i);
        if (m.every(Boolean)) window.setTimeout(() => endRef.current(true), 450);
        return;
      }
      const slip = isSlip(board.cards, seen.current, first, i);
      seen.current.add(first).add(i);
      if (slip) {
        streak.current = 0;
        slips.current += 1;
        slipsSinceLast.current += 1;
      }
      setWrongPair(slip ? pair : []);
      setFeedback({ kind: slip ? "slip" : "explore", key });
      pending.current = window.setTimeout(flipDown, MISMATCH_MS);
    },
    [board, flipDown],
  );

  useEffect(() => () => window.clearTimeout(pending.current), []);

  const score = sumPoints(pairs) + bonuses.reduce((a, b) => a + b, 0);
  const found = matched.filter(Boolean).length / 2;
  const total = board.cards.length / 2;
  const faceUp = (i: number) => phase === "peek" || phase === "timeout" || phase === "over" || matched[i] || up.includes(i);

  let prompt = "Find the pairs";
  if (phase === "intro") prompt = `Board ${bi + 1}`;
  else if (phase === "peek") prompt = "Memorise";
  else if (phase === "clear") prompt = "Board clear!";
  else if (phase === "timeout") prompt = "Time's up";
  else if (phase === "over") prompt = "All boards done";

  return (
    <div className={s.game} data-testid="pairs" data-phase={phase} data-board={bi}>
      <GameHud round={bi + 1} rounds={boards.length} label="Board" prompt={prompt} score={score} timer={phase === "play" ? { key: `b${bi}`, ms: board.timeMs, tone: "accent" } : null} />
      <div className={k.duo}>
        <div className={k.fit}>
          <div
            className={s.table}
            style={{ "--long": Math.max(board.cols, board.rows), "--short": Math.min(board.cols, board.rows) } as CSSProperties}
          >
            <div key={`g${bi}`} className={s.grid} data-phase={phase} role="group" aria-label="Cards">
              {board.cards.map((sym, i) => {
                const symbol = board.symbols[sym]!;
                const open = faceUp(i);
                return (
                  <button
                    key={i}
                    type="button"
                    className={s.card}
                    data-open={open || undefined}
                    data-matched={matched[i] || undefined}
                    data-wrong={wrongPair.includes(i) || undefined}
                    data-symbol={sym}
                    data-testid="pairs-card"
                    style={{ "--d": i / board.cards.length } as CSSProperties}
                    onClick={() => tap(i)}
                    disabled={phase !== "play" || matched[i]}
                    aria-label={open ? `${symbol.colour} ${symbol.shape}` : `Card ${i + 1}, face down`}
                  >
                    <span className={s.flip}>
                      <span className={s.back} aria-hidden>
                        <svg viewBox="0 0 60 60" className={`${s.emblem} ${toys.keeps}`}>
                          <path d="M30 3 L54 30 L30 57 L6 30 Z" fill="rgb(var(--room-tint))" opacity="0.5" />
                          <path d="M30 13 L45 30 L30 47 L15 30 Z" fill="#fff" opacity="0.85" />
                          <path d="M30 13 L45 30 H15 Z" fill="rgb(var(--room-tint))" opacity="0.55" />
                        </svg>
                      </span>
                      <span className={s.front} aria-hidden>
                        <span className={`${toys.cream} ${s.paper}`} />
                        <Toy shape={symbol.shape} colour={symbol.colour} className={s.toy} />
                      </span>
                    </span>
                    {burst?.cards.includes(i) && <Spark key={burst.key} tone="great" sparks={10} spread={70} />}
                  </button>
                );
              })}
            </div>
            {phase === "intro" && (
              <BigTitle key={`i${bi}`} ms={INTRO_MS} sub={board.twins ? "Same shapes, two colours each" : `Watch closely: ${(board.peekMs / 1000).toFixed(1)} s peek`}>
                {total} pairs
              </BigTitle>
            )}
            {phase === "clear" && lastBonus && (
              <BigTitle won sub={`+${lastBonus.time} time · +${lastBonus.clean} clean`}>
                Board clear
              </BigTitle>
            )}
            {/* Out of time: the words lift off so you can see where the rest were. */}
            {phase === "timeout" && (
              <BigTitle ms={1200} sub={`${found} of ${total} pairs found`}>
                Out of time
              </BigTitle>
            )}
          </div>
        </div>
        <div className={`${s.side} ${beside.roomy}`}>
          <div className={s.tray} data-full={found === total || undefined} style={{ "--n": total } as CSSProperties} aria-hidden>
            {board.symbols.map((_, n) => {
              const got = tray[n] === undefined ? undefined : board.symbols[tray[n]!]!;
              return (
                <span key={`${bi}-${n}`} className={`${k.slot} ${s.nook}`}>
                  {got && <Toy shape={got.shape} colour={got.colour} className={s.won} />}
                </span>
              );
            })}
          </div>
          <div className={k.foot} aria-live="polite">
            {phase === "play" && feedback?.kind === "match" ? (
              <PointsLine points={feedback.pair.points} parts={["100 pair"]} multiplier={feedback.pair.multiplier} />
            ) : phase === "play" && feedback?.kind === "slip" ? (
              <Miss key={feedback.key}>Slip: you had seen that one. Combo lost.</Miss>
            ) : (
              <p className={`${k.hint} ${beside.hint}`} key={feedback?.key}>
                {phase === "play" && feedback?.kind === "explore"
                  ? "Two new cards, no penalty"
                  : phase === "peek"
                    ? "Remember where everything is"
                    : phase === "play"
                      ? "Flip two cards"
                      : `${found} of ${total} pairs`}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
