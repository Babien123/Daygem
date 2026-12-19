"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Glyph, GLYPH_HEX } from "@/games/kit/memory-glyphs";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { boardBonus, createBoards, isSlip, type PairOutcome, scorePair } from "./logic";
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
  const [burst, setBurst] = useState<{ cards: number[]; key: number; colour: string } | null>(null);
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
        for (let k = 0; k < remaining; k++) missRounds.current.push({ quality: 0, points: 0 });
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
        setBurst({ cards: pair, key, colour: GLYPH_HEX[board.symbols[board.cards[i]!]!.colour] });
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

      <div className={s.meter} aria-hidden>
        {Array.from({ length: total }, (_, k) => (
          <span key={`${bi}-${k}`} data-on={k < found || undefined} />
        ))}
      </div>

      <div className={s.stage} data-phase={phase}>
        <div
          key={`g${bi}`}
          className={s.grid}
          data-phase={phase}
          style={{ "--cols": board.cols, "--rows": board.rows } as CSSProperties}
          role="group"
          aria-label="Cards"
        >
          {board.cards.map((sym, i) => {
            const symbol = board.symbols[sym]!;
            const hex = GLYPH_HEX[symbol.colour];
            const row = Math.floor(i / board.cols);
            const col = i % board.cols;
            const open = faceUp(i);
            const bursting = burst?.cards.includes(i);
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
                style={{ "--c": hex, "--cglow": `${hex}55`, "--ctint": `${hex}22`, "--d": row + col } as CSSProperties}
                onClick={() => tap(i)}
                disabled={phase !== "play" || matched[i]}
                aria-label={open ? `${symbol.colour} ${symbol.shape}` : `Card ${i + 1}, face down`}
              >
                <span className={s.flip}>
                  <span className={s.back} aria-hidden>
                    <svg viewBox="0 0 40 40" className={s.backMark}>
                      <path d="M20 6 L31 16 L20 34 L9 16 Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                      <path d="M9 16 H31 M15 16 L20 34 L25 16 M15 16 L20 6 L25 16" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" opacity="0.6" />
                    </svg>
                  </span>
                  <span className={s.front} aria-hidden>
                    <Glyph shape={symbol.shape} colour={hex} className={s.glyph} />
                  </span>
                </span>
                {bursting && (
                  <span key={burst!.key} className={s.burst} aria-hidden>
                    {Array.from({ length: 8 }, (_, k) => (
                      <span key={k} style={{ "--a": `${k * 45 + 22}deg` } as CSSProperties} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {phase === "intro" && (
          <div className={s.overlay} key={`i${bi}`}>
            <span className={s.eyebrow}>Board {bi + 1} of {boards.length}</span>
            <span className={s.big}>{total} pairs</span>
            <span className={s.sub}>{board.twins ? "Same shapes, two colours each" : `Watch closely: ${(board.peekMs / 1000).toFixed(1)} s peek`}</span>
          </div>
        )}
        {(phase === "clear" || phase === "timeout") && lastBonus && (
          <div className={s.overlay} key={`e${bi}`} data-kind={phase}>
            <span className={s.big}>{phase === "clear" ? "Board clear" : "Out of time"}</span>
            {phase === "clear" ? (
              <span className={s.bonusRow}>
                <span>
                  <b>+{lastBonus.time}</b> time
                </span>
                <span>
                  <b>+{lastBonus.clean}</b> clean
                </span>
              </span>
            ) : (
              <span className={s.sub}>
                {found} of {total} pairs found
              </span>
            )}
          </div>
        )}
      </div>

      <div className={s.footer} aria-live="polite">
        {phase === "play" && feedback?.kind === "match" ? (
          <PointsLine points={feedback.pair.points} parts={["100 pair"]} multiplier={feedback.pair.multiplier} />
        ) : phase === "play" && feedback?.kind === "slip" ? (
          <span className={s.bad} key={feedback.key}>
            <MissSound />
            Slip: you had seen that one. Combo lost.
          </span>
        ) : phase === "play" && feedback?.kind === "explore" ? (
          <span className={s.hint} key={feedback.key}>
            Two new cards, no penalty
          </span>
        ) : (
          <span className={s.hint}>
            {phase === "peek" ? "Remember where everything is" : phase === "play" ? "Flip two cards" : `${found} of ${total} pairs`}
          </span>
        )}
      </div>
    </div>
  );
}
