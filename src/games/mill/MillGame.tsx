"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import { Disc } from "@/games/kit/DuelPieces";
import type { GameViewProps } from "@/platform/types";
import { ADJ, AI, aiMove, apply, closesMill, count, createSetup, EMPTY, MILLS, type Move, PIECES, POINTS, QUIET_LIMIT, result, scoreGame, type Side, type State, steps, takeable, YOU } from "./logic";
import { POS } from "./geometry";
import { MILL_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Mill.module.css";

interface View {
  st: State;
  /** Stable id per piece (or -1), so a piece glides when it slides. */
  ids: number[];
  nextId: number;
  last: Move | null;
  lastBy: Side | null;
  /** The mill the last move closed, for the glow. */
  mill: number[] | null;
  /** Taken piece, drawn while it fades. */
  gone: { id: number; at: number; side: Side } | null;
}

/** The inlaid lines between the points. */
const LINES = ADJ.flatMap((a, i) => a.filter((j) => j > i).map((j) => `M${POS[i]!.join(" ")}L${POS[j]!.join(" ")}`)).join("");

/** The mill that a piece arriving on `to` closes, if any. */
function millAt(board: number[], to: number): number[] | null {
  const side = board[to];
  return MILLS.find((m) => m.includes(to) && m.every((j) => board[j] === side)) ?? null;
}

export function MillGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("mill");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [v, setV] = useState<View>({ st: setup.state, ids: Array(POINTS).fill(-1), nextId: 0, last: null, lastBy: null, mill: null, gone: null });
  const [sel, setSel] = useState<number | null>(null);
  /** A step that closed a mill, waiting for you to pick the piece to take. */
  const [pending, setPending] = useState<{ from: number; to: number } | null>(null);
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);
  const wrap = useRef<HTMLDivElement>(null);
  const [bursts, burst] = useBursts();

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const { st } = v;
  const res = result(st);
  const over = res !== null;
  const outcome = over ? scoreGame(st, moves) : null;
  useDuelEndSound(outcome?.result);
  const yourTurn = st.turn === YOU && !over;
  const placing = st.hand[YOU] > 0;

  const yourSteps = useMemo(() => (yourTurn ? steps(st, YOU) : []), [st, yourTurn]);
  const takeTargets = useMemo(() => {
    if (!pending) return new Set<number>();
    const b = st.board.slice();
    if (pending.from >= 0) b[pending.from] = EMPTY;
    b[pending.to] = YOU;
    return new Set(takeable(b, AI));
  }, [pending, st.board]);
  const movable = useMemo(() => new Set(yourSteps.filter((x) => x.from >= 0).map((x) => x.from)), [yourSteps]);
  const targets = useMemo(() => {
    if (pending) return new Set<number>();
    if (placing) return new Set(yourSteps.map((x) => x.to));
    return new Set(sel === null ? [] : yourSteps.filter((x) => x.from === sel).map((x) => x.to));
  }, [pending, placing, yourSteps, sel]);

  const go = useCallback((from: View, m: Move) => {
    const side = from.st.turn;
    const next = apply(from.st, m);
    const ids = from.ids.slice();
    let nextId = from.nextId;
    const goneId = m.take >= 0 ? ids[m.take]! : -1;
    if (m.from >= 0) {
      ids[m.to] = ids[m.from]!;
      ids[m.from] = -1;
    } else ids[m.to] = nextId++;
    if (m.take >= 0) ids[m.take] = -1;
    const board = from.st.board.slice();
    if (m.from >= 0) board[m.from] = EMPTY;
    board[m.to] = side;
    const mill = m.take >= 0 || closesMill(from.st.board, m.from, m.to, side) ? millAt(board, m.to) : null;
    setV({ st: next, ids, nextId, last: m, lastBy: side, mill, gone: m.take >= 0 ? { id: goneId, at: m.take, side: side === YOU ? AI : YOU } : null });
    sfx.place();
    if (m.take >= 0) window.setTimeout(() => sfx.thud(), 260);
    return mill;
  }, []);

  const fire = (at: number, label: string) => {
    const el = wrap.current;
    if (!el) return;
    burst({ x: POS[at]![0], y: POS[at]![1], tone: "great", label, sparks: 12 });
  };

  const tap = (i: number) => {
    if (!yourTurn) return;
    if (pending) {
      if (!takeTargets.has(i)) return;
      const m = { ...pending, take: i };
      setPending(null);
      setSel(null);
      setMoves((n) => n + 1);
      go(v, m);
      fire(i, "Taken");
      return;
    }
    if (targets.has(i)) {
      const from = placing ? -1 : sel!;
      if (closesMill(st.board, from, i, YOU) && st.board.includes(AI)) {
        // Show the piece in place, then ask which computer piece to take.
        setPending({ from, to: i });
        sfx.levelUp();
        fire(i, "Mill!");
        return;
      }
      setSel(null);
      setMoves((n) => n + 1);
      go(v, { from, to: i, take: -1 });
      return;
    }
    if (!placing && movable.has(i)) {
      setSel(sel === i ? null : i);
      sfx.tap();
    } else setSel(null);
  };

  useAiTurn(st.turn === AI && !over, () => {
    const m = aiMove(st, setup.aiSeed, "normal");
    if (m) go(v, m);
  }, 700, st);

  const finish = useCallback(() => {
    if (finished.current || !outcome) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [outcome, onFinish]);

  // What the board shows: while a take is pending, your piece already stands on its new point.
  const shown = st.board.slice();
  const shownIds = v.ids.slice();
  if (pending) {
    if (pending.from >= 0) {
      shown[pending.from] = EMPTY;
      shownIds[pending.to] = shownIds[pending.from]!;
      shownIds[pending.from] = -1;
    } else shownIds[pending.to] = v.nextId;
    shown[pending.to] = YOU;
  }
  const glow = pending ? millAt(shown, pending.to) : v.mill;
  const pieces: { id: number; at: number; side: Side; dying?: boolean }[] = [];
  shownIds.forEach((id, at) => id >= 0 && pieces.push({ id, at, side: shown[at] as Side }));
  if (v.gone) pieces.push({ ...v.gone, dying: true });
  pieces.sort((a, b) => a.id - b.id);

  const prompt = over
    ? res === YOU ? (count(st, AI) < 3 ? "Down to two: you win" : "The computer is boxed in") : res === AI ? (count(st, YOU) < 3 ? "You're down to two" : "You have no move") : "Draw: no capture in 20 moves"
    : pending ? "Mill! Take a computer piece"
    : placing ? `Place a piece (${st.hand[YOU]} left)`
    : sel !== null ? "Slide to a gold point" : "Pick a piece to slide";

  const youN = count(st, YOU);
  const aiN = count(st, AI);
  const movingPhase = st.hand[YOU] === 0 && st.hand[AI] === 0;

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={MILL_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome?.result} turn={st.turn === YOU ? "you" : "ai"} text={prompt} />} score={outcome?.points ?? 0} />
      <DuelTally you={youN} ai={aiN} youLabel="Your pieces" aiLabel="Its pieces" turn={over ? "over" : st.turn === YOU ? "you" : "ai"} youMark={<span className={`${d.mark} ${d.markYou}`} />} aiMark={<span className={`${d.mark} ${d.markAi}`} />} bar={youN / (youN + aiN)} />
      <div className={d.boardWrap} ref={wrap}>
        <div className={s.board} data-testid="mill" data-turn={over ? "over" : st.turn === YOU ? "you" : "ai"} data-phase={pending ? "take" : placing ? "place" : "move"}>
          <svg className={s.lines} viewBox="0 0 100 100" aria-hidden>
            <path className={s.grooves} d={LINES} />
            <path className={s.inlay} d={LINES} />
            {POS.map(([x, y], i) => (
              <circle key={i} className={s.stud} cx={x} cy={y} r="2.3" />
            ))}
            {v.last && v.last.from >= 0 && <line className={s.trail} x1={POS[v.last.from]![0]} y1={POS[v.last.from]![1]} x2={POS[v.last.to]![0]} y2={POS[v.last.to]![1]} />}
            {glow && <polyline key={glow.join("-") + moves} className={s.glow} data-side={shown[glow[0]!] === YOU ? "you" : "ai"} points={glow.map((i) => POS[i]!.join(",")).join(" ")} />}
          </svg>
          {POS.map(([x, y], i) => {
            const t = targets.has(i);
            const can = !pending && !placing && movable.has(i);
            const take = takeTargets.has(i);
            return (
              <button
                key={i}
                type="button"
                className={s.pt}
                data-cell={i}
                data-target={t || undefined}
                data-movable={can || undefined}
                data-take={take || undefined}
                data-selected={sel === i || undefined}
                disabled={!t && !can && !take}
                onClick={() => tap(i)}
                style={{ left: `${x}%`, top: `${y}%` }}
                aria-label={take ? "Take this computer piece" : t ? (placing ? "Place here" : "Slide here") : shown[i] === YOU ? "Your piece" : shown[i] === AI ? "Computer piece" : "Empty point"}
              >
                <span className={s.dot} />
              </button>
            );
          })}
          <div className={s.layer} aria-hidden>
            {pieces.map((p) => (
              <span
                key={p.id}
                className={s.piece}
                data-side={p.side === YOU ? "you" : "ai"}
                data-dying={p.dying || undefined}
                data-movable={(!p.dying && !pending && !placing && yourTurn && movable.has(p.at)) || undefined}
                data-selected={(!p.dying && sel === p.at && !pending) || undefined}
                data-take={(!p.dying && takeTargets.has(p.at)) || undefined}
                data-mill={(!p.dying && glow?.includes(p.at)) || undefined}
                data-glad={(over && res === p.side) || undefined}
                style={{ "--x": POS[p.at]![0], "--y": POS[p.at]![1], "--k": glow?.includes(p.at) ? glow.indexOf(p.at) : p.id % 7 } as React.CSSProperties}
              >
                <Disc side={p.side === YOU ? "you" : "ai"} className={s.disc} />
              </span>
            ))}
          </div>
          <Bursts bursts={bursts} />
        </div>
        <DuelBanner result={outcome?.result} sub={over ? `${youN} pieces to ${aiN}` : undefined} />
      </div>
      <div className={`${d.extra} ${s.hands}`} aria-label={`To place: you ${st.hand[YOU]}, computer ${st.hand[AI]}`}>
        {movingPhase ? (
          <span className={s.quiet}>
            {over ? "" : `No capture for ${st.quiet} of ${QUIET_LIMIT} moves`}
            {!over && (
              <i>
                <b style={{ transform: `scaleX(${st.quiet / QUIET_LIMIT})` }} />
              </i>
            )}
          </span>
        ) : (
          <>
            <Tray side="you" left={st.hand[YOU] - (pending && pending.from < 0 ? 1 : 0)} />
            <span className={s.handLabel}>to place</span>
            <Tray side="ai" left={st.hand[AI]} />
          </>
        )}
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint="Three of yours along one side of a square is a mill: take a computer piece."
        summary={outcome?.result === "win" ? `600 for the win + 40 per piece you kept + a quick-win bonus` : outcome?.result === "draw" ? "400 for a draw" : `70 per computer piece you took + 2 per move`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}

/** The pieces a side has not placed yet, in their hollows. */
function Tray({ side, left }: { side: "you" | "ai"; left: number }) {
  return (
    <span className={s.tray} data-side={side}>
      {Array.from({ length: PIECES }, (_, k) => (
        <i key={k}>{k < left && <Disc side={side} className={s.small} />}</i>
      ))}
    </span>
  );
}
