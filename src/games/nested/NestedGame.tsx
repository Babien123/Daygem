"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import { Bursts, useBursts } from "@/games/kit/Juice";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, bigWinner, createSetup, isOver, legal, play, scoreGame, type State, YOU } from "./logic";
import { Cross, Ring } from "./glyph";
import { NESTED_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Nested.module.css";

export function NestedGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("nested");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>(setup.state);
  const [hover, setHover] = useState<number | null>(null);
  const [note, setNote] = useState<{ n: number; text: string } | null>(null);
  const [moves, setMoves] = useState(0);
  const [bursts, burst] = useBursts();
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = isOver(st);
  const outcome = scoreGame(st);
  useDuelEndSound(over ? outcome.result : null);
  const moveSet = useMemo(() => new Set(st.turn === YOU && !over ? legal(st) : []), [st, over]);
  const big = bigWinner(st);

  const apply = useCallback((from: State, i: number) => {
    const next = play(from, i);
    const b = Math.floor(i / 9);
    setSt(next);
    if (next.boards[b] !== from.boards[b] && (next.boards[b] === YOU || next.boards[b] === AI)) {
      if (next.boards[b] === YOU) sfx.correct(2);
      else sfx.back();
      setNote({ n: performance.now(), text: next.boards[b] === YOU ? "Board won!" : "Computer takes a board" });
      burst({ x: ((b % 3) + 0.5) * (100 / 3), y: (Math.floor(b / 3) + 0.5) * (100 / 3), tone: next.boards[b] === YOU ? "great" : "bad", sparks: 18, spread: 96 });
    } else sfx.place();
    if (next.forced < 0 && !isOver(next) && from.turn === AI) setNote({ n: performance.now(), text: "Free move: play in any open board" });
  }, [burst]);

  const pick = (i: number) => {
    if (!moveSet.has(i)) return;
    setHover(null);
    setMoves((m) => m + 1);
    apply(st, i);
  };

  useAiTurn(st.turn === AI && !over, () => apply(st, aiMove(st, setup.seed)), 650, st);

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const active = new Set([...moveSet].map((i) => Math.floor(i / 9)));
  // Where would a move send the computer? Light that board while hovering.
  const sendTo = hover !== null ? (st.boards[hover % 9] === 0 ? hover % 9 : -1) : null;

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={NESTED_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome.result} turn={st.turn === YOU ? "you" : "ai"} text={!over && st.turn === YOU && st.forced < 0 ? "Play in any board" : undefined} />} score={over ? outcome.points : 0} />
      <DuelTally
        you={outcome.you}
        ai={outcome.ai}
        turn={over ? "over" : st.turn === YOU ? "you" : "ai"}
        youMark={<span className={s.mark}><Ring /></span>}
        aiMark={<span className={s.mark}><Cross /></span>}
        bar={outcome.you + outcome.ai ? outcome.you / (outcome.you + outcome.ai) : 0.5}
      />
      <div className={d.boardWrap}>
        <div className={s.big} data-testid="nested-board" data-turn={over ? "over" : st.turn === YOU ? "you" : "ai"} onPointerLeave={() => setHover(null)}>
          {Array.from({ length: 9 }, (_, b) => {
            const res = st.boards[b];
            return (
              <div
                key={b}
                className={s.small}
                data-board={b}
                data-active={active.has(b) || undefined}
                data-send={sendTo === b || (sendTo === -1 && st.boards[b] === 0) || undefined}
                data-won={res === YOU ? "you" : res === AI ? "ai" : res === 3 ? "full" : undefined}
                data-line={big.line.includes(b) || undefined}
              >
                {Array.from({ length: 9 }, (_, c) => {
                  const i = b * 9 + c;
                  const v = st.cells[i];
                  const can = moveSet.has(i);
                  return (
                    <button
                      key={c}
                      type="button"
                      className={s.cell}
                      data-cell={i}
                      data-legal={can || undefined}
                      data-last={st.last === i || undefined}
                      disabled={!can}
                      onClick={() => pick(i)}
                      onPointerEnter={() => can && setHover(i)}
                      onFocus={() => can && setHover(i)}
                      aria-label={v === YOU ? "Your ring" : v === AI ? "Computer cross" : can ? `Board ${b + 1}, square ${c + 1}` : "Empty"}
                    >
                      {v === YOU && <Ring anim={st.last === i} />}
                      {v === AI && <Cross anim={st.last === i} />}
                      {!v && hover === i && <span className={s.ghost}><Ring /></span>}
                    </button>
                  );
                })}
                {(res === YOU || res === AI) && <span className={s.stamp}>{res === YOU ? <Ring anim big /> : <Cross anim big />}</span>}
              </div>
            );
          })}
          <Bursts bursts={bursts} />
        </div>
        <DuelToast note={note} />
        <DuelBanner result={over ? outcome.result : null} sub={over ? (big.side ? "Three boards in a row" : `Boards ${outcome.you} – ${outcome.ai}`) : undefined} />
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint="The square you pick decides the computer's next board (it glows pink)."
        summary={outcome.result === "win" ? `600 for the win + ${outcome.points - 600} bonus` : outcome.result === "draw" ? "400 for a draw" : `45 per board you won (${outcome.you})`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
