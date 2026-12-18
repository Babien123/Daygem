"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { aiMove, createSetup, loser, move, movesFrom, region, scoreGame, type State, xy } from "./logic";
import { CRUMBLE_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Crumble.module.css";

export function CrumbleGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("crumble");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>(setup.state);
  const [fallen, setFallen] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const lost = loser(st);
  const over = lost !== null;
  const outcome = scoreGame(st, moves);
  useDuelEndSound(over ? outcome.result : null);
  const targets = useMemo(() => (st.turn === "you" && !over ? movesFrom(st, "you") : []), [st, over]);

  const go = useCallback((from: State, to: number) => {
    setFallen(from.turn === "you" ? from.you : from.ai);
    setSt(move(from, to));
    sfx.whoosh();
    window.setTimeout(() => sfx.thud(), 240);
  }, []);

  const tap = (i: number) => {
    if (!targets.includes(i)) return;
    setHover(null);
    setMoves((m) => m + 1);
    go(st, i);
  };

  useAiTurn(st.turn === "ai" && !over, () => go(st, aiMove(st, setup.seed)), 700, st);

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const yourRoom = region(st, "you");
  const aiRoom = region(st, "ai");
  const piece = (at: number, side: "you" | "ai") => {
    const [x, y] = xy(at);
    return <span key={side} className={s.piece} data-side={side} data-stuck={lost === side || undefined} data-testid={`crumble-${side}`} style={{ transform: `translate(${x * 100}%, ${y * 100}%)` }}><i /></span>;
  };

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={CRUMBLE_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome.result} turn={st.turn} text={over ? (lost === "ai" ? "Computer is stranded" : "You're stranded") : undefined} />} score={over ? outcome.points : 0} timer={null} />
      <DuelTally you={movesFrom(st, "you").length} ai={movesFrom(st, "ai").length} youLabel="Your moves" aiLabel="Its moves" turn={over ? "over" : st.turn} youMark={<span className={`${d.mark} ${d.markYou}`} />} aiMark={<span className={`${d.mark} ${d.markAi}`} />} bar={yourRoom + aiRoom ? yourRoom / (yourRoom + aiRoom) : 0.5} />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="crumble-board" data-turn={over ? "over" : st.turn} onPointerLeave={() => setHover(null)}>
          {st.floor.map((on, i) => {
            const t = targets.includes(i);
            const [x, y] = xy(i);
            const onPath = hover !== null && t && between(st.you, hover, i);
            return (
              <button
                key={i}
                type="button"
                className={s.tile}
                data-cell={i}
                data-gone={!on || undefined}
                data-falling={fallen === i || undefined}
                data-target={t || undefined}
                data-path={onPath || undefined}
                disabled={!t}
                onClick={() => tap(i)}
                onPointerEnter={() => t && setHover(i)}
                onFocus={() => t && setHover(i)}
                style={{ "--d": `${((x * 7 + y * 13) % 5) * 40}ms` } as React.CSSProperties}
                aria-label={!on ? "Hole" : t ? `Slide to column ${x + 1}, row ${y + 1}` : "Tile"}
              >
                {t && <span className={s.dot} />}
              </button>
            );
          })}
          {piece(st.you, "you")}
          {piece(st.ai, "ai")}
        </div>
        <DuelBanner result={over ? outcome.result : null} sub={over ? (lost === "ai" ? `You still reach ${yourRoom} tiles` : "No tile left to slide to") : undefined} />
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint="The bar shows how much floor each of you can still reach."
        summary={outcome.result === "win" ? `660 for the win + 20 × ${yourRoom} reachable tiles` : `14 per move you made (${moves})`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}

/** Is tile i on the straight line from a to b (inclusive of b)? */
function between(a: number, b: number, i: number) {
  const [ax, ay] = xy(a);
  const [bx, by] = xy(b);
  const [x, y] = xy(i);
  const dx = Math.sign(bx - ax);
  const dy = Math.sign(by - ay);
  const steps = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
  for (let k = 1; k <= steps; k++) if (ax + dx * k === x && ay + dy * k === y) return true;
  return false;
}
