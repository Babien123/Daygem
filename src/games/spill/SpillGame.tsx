"use client";

import { type CSSProperties, memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, colourOf, COLOURS, createSetup, gain, isOver, legalColours, majority, N, NEIGHBOURS, pick, ROCK, scoreGame, type Side, START, type State, winner, YOU } from "./logic";
import { SPILL_BAR, SPILL_NAMES } from "./palette";
import { Drop, fromSpring, PoolMark, PoolShape, TileMark, Tiles, type Who } from "./Pools";
import { SPILL_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import { regionPath } from "@/games/kit/grid-outline";
import s from "./Spill.module.css";

/** Room round the squares, in squares: the board's edge, and a little more below for the thick sides. */
const EDGE = 0.25;
const SIZE = N + 2 * EDGE;
const VIEW = `${-EDGE} ${-EDGE + 0.04} ${SIZE} ${SIZE}`;
const percent = (v: number) => `${((v + EDGE) / SIZE) * 100}%`;

/** The new colour on its way out from a side's corner, over the pool as it was. */
interface Wave {
  n: number;
  owner: number[];
  colour: number;
  /** How far it has to go, in squares, and how long that takes. */
  reach: number;
  ms: number;
}

const Board = memo(function Board({ colours }: { colours: number[] }) {
  return (
    <svg viewBox={VIEW} className={s.layer} aria-hidden>
      <Tiles colours={colours} columns={N} />
    </svg>
  );
});

const Pool = memo(function Pool({ side, owner, colour, wave, won }: { side: Who; owner: number[]; colour: number; wave?: Wave; won: boolean }) {
  const code = side === "you" ? YOU : AI;
  const at = START[code];
  const flow = wave && { "--reach": `${(wave.reach / SIZE) * 100}%`, "--ms": `${wave.ms}ms`, "--cx": percent((at % N) + 0.5), "--cy": percent(Math.floor(at / N) + 0.5) };
  return (
    <>
      {wave && (
        <svg viewBox={VIEW} className={s.layer} aria-hidden>
          <PoolShape side={side} colour={wave.colour} owner={wave.owner} columns={N} spring={at} />
        </svg>
      )}
      <svg key={wave?.n ?? 0} viewBox={VIEW} className={s.layer} data-flow={wave && ""} data-won={won || undefined} style={flow as CSSProperties} aria-hidden>
        <PoolShape side={side} colour={colour} owner={owner} columns={N} spring={at} swell={wave?.reach} />
      </svg>
    </>
  );
});

export function SpillGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("spill");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>(setup.state);
  const [waves, setWaves] = useState<Partial<Record<Side, Wave>>>({});
  /** Squares the last pick took, with the time the wave gets there. */
  const [drops, setDrops] = useState<Array<{ i: number; delay: number }>>([]);
  const [bursts, burst] = useBursts();
  const [hover, setHover] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);
  const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));

  useEffect(() => {
    start.current = performance.now();
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);

  const over = isOver(st);
  const w = winner(st);
  const outcome = over ? scoreGame(st) : null;
  useDuelEndSound(outcome?.result);
  const need = majority(st);
  const yourTurn = st.turn === YOU && !over;
  const options = useMemo(() => (yourTurn ? new Set(legalColours(st)) : new Set<number>()), [st, yourTurn]);
  /** What each colour would give you, also while the computer thinks. */
  const gains = useMemo(() => Array.from({ length: COLOURS }, (_, k) => gain({ ...st, turn: YOU }, k)), [st]);
  /** The outline of what the hovered colour would soak up. */
  const preview = useMemo(() => {
    if (hover === null || !options.has(hover)) return "";
    const taken: number[] = Array(N * N).fill(0);
    const queue: number[] = [];
    for (let i = 0; i < N * N; i++) if (st.owner[i] === YOU) queue.push(i);
    for (let q = 0; q < queue.length; q++)
      for (const j of NEIGHBOURS[queue[q]!]!)
        if (!taken[j] && st.owner[j] === 0 && st.colour[j] === hover) (taken[j] = 1), queue.push(j);
    return regionPath(N, taken, 1, 0.03, 0.26, 0.2);
  }, [hover, options, st]);

  const choose = useCallback(
    (from: State, k: number) => {
      const r = pick(from, k);
      const side = from.turn;
      const dist = r.state.owner.map((o, i) => (o === side ? fromSpring(i, side, N) : 0));
      const reach = Math.max(...dist) + 0.9;
      const ms = Math.min(820, 280 + reach * 48);
      const arrive = (i: number) => Math.round((dist[i]! / reach) * ms);
      setSt(r.state);
      setWaves((all) => ({ ...all, [side]: { n: r.state.ply, owner: from.owner, colour: colourOf(from, side), reach, ms } }));
      setDrops(r.added.filter((_, n) => n % Math.ceil(r.added.length / 9) === 0).map((i) => ({ i, delay: arrive(i) })));
      sfx.whoosh();
      r.added.filter((_, n) => n % 4 === 0).slice(0, 5).forEach((i, n) => later(arrive(i) + n * 45, () => sfx.pop()));
      if (!r.added.length) return;
      const mean = (of: (i: number) => number) => r.added.reduce((sum, i) => sum + of(i), 0) / r.added.length + 0.5;
      const [x, y] = [mean((i) => i % N), mean((i) => Math.floor(i / N))].map((v) => Math.min(92, Math.max(8, ((v + EDGE) / SIZE) * 100))) as [number, number];
      later(ms * 0.75, () => burst({ x, y, tone: side === AI ? "accent" : r.added.length > 7 ? "great" : "good", label: `+${r.added.length}`, sparks: side === AI ? 0 : Math.min(14, 4 + r.added.length) }));
    },
    [burst],
  );

  const tapColour = (k: number) => {
    if (!options.has(k)) return;
    setHover(null);
    setMoves((m) => m + 1);
    choose(st, k);
  };

  useEffect(() => {
    if (!yourTurn) return;
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key) - 1;
      if (k >= 0 && k < COLOURS && options.has(k)) tapColour(k);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Long enough for your wave to reach the end first.
  useAiTurn(st.turn === AI && !over, () => choose(st, aiMove(st, setup.aiSeed, "normal")), 950, st);

  const finish = useCallback(() => {
    if (finished.current || !outcome) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [outcome, onFinish]);

  const [yourK, aiK] = [colourOf(st, YOU), colourOf(st, AI)];
  const turn = over ? "over" : st.turn === YOU ? "you" : "ai";
  const [mine, theirs] = [SPILL_BAR[yourK]!, SPILL_BAR[aiK]!];
  const left = need - st.you;

  return (
    <div className={d.game} style={{ "--you-a": mine[0], "--you-b": mine[1], "--you-t": mine[2], "--foe-a": theirs[0], "--foe-b": theirs[1], "--foe-t": theirs[2] } as CSSProperties}>
      {tips && <FirstTimeTips tips={SPILL_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome?.result} turn={st.turn === YOU ? "you" : "ai"} text={over ? (w === YOU ? `You win ${st.you}–${st.ai}` : w === AI ? `Computer wins ${st.ai}–${st.you}` : "Draw") : moves ? `${left} more to win` : "Pick a colour"} />} score={outcome?.points ?? 0} />
      <DuelTally you={st.you} ai={st.ai} turn={turn} youMark={<PoolMark side="you" colour={yourK} className={`${d.mark} ${s.mark}`} />} aiMark={<PoolMark side="ai" colour={aiK} className={`${d.mark} ${s.mark}`} />} bar={st.you / (st.you + st.ai)} />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="spill" data-turn={turn} data-you={st.you} data-ai={st.ai}>
          <Board colours={setup.state.colour} />
          <Pool side="ai" owner={st.owner} colour={aiK} wave={waves[AI]} won={w === AI} />
          <Pool side="you" owner={st.owner} colour={yourK} wave={waves[YOU]} won={w === YOU} />
          {yourTurn && <span key={st.ply} className={s.pulse} />}
          <svg viewBox={VIEW} className={s.layer} aria-hidden>
            <path d={preview} className={s.preview} />
            {drops.map(({ i, delay }, n) => (
              <Drop key={`${st.ply}-${i}`} colour={st.colour[i]!} x={i % N} y={Math.floor(i / N)} delay={delay} lean={((n * 5) % 7) / 10 - 0.3} />
            ))}
          </svg>
          <div className={s.squares} style={{ inset: `${percent(-0.04)} ${percent(0)} ${percent(0.04)}` }}>
            {st.colour.map((k, i) => {
              const o = st.owner[i];
              const on = k !== ROCK && o === 0 && options.has(k);
              return (
                <button
                  key={i}
                  type="button"
                  tabIndex={-1}
                  className={s.sq}
                  disabled={!on}
                  onClick={() => tapColour(k)}
                  onPointerEnter={() => on && setHover(k)}
                  onPointerLeave={() => setHover(null)}
                  aria-label={k === ROCK ? "Rock" : `${SPILL_NAMES[k]}${o === YOU ? ", yours" : o === AI ? ", computer's" : ""}`}
                />
              );
            })}
          </div>
          <Bursts bursts={bursts} />
        </div>
        <DuelBanner result={outcome?.result} sub={over ? `${st.you} squares to ${st.ai}` : undefined} />
      </div>
      <div className={d.extra}>
        <div className={s.palette} data-over={over || undefined} role="group" aria-label="Pick a colour" data-testid="spill-palette">
          {SPILL_NAMES.map((name, k) => {
            const ok = options.has(k);
            const holder = k === yourK ? "you" : k === aiK ? "ai" : undefined;
            return (
              <button
                key={k}
                type="button"
                className={s.swatch}
                data-colour={k}
                data-gain={ok ? gains[k] : undefined}
                data-holder={holder}
                disabled={!ok}
                onClick={() => tapColour(k)}
                onPointerEnter={() => ok && setHover(k)}
                onPointerLeave={() => setHover(null)}
                onFocus={() => ok && setHover(k)}
                onBlur={() => setHover(null)}
                aria-label={`${name}${ok ? `, gains ${gains[k]}` : holder === "you" ? ", your colour" : holder ? ", the computer's colour" : ""}`}
              >
                {holder ? <PoolMark side={holder} colour={k} className={s.face} /> : <TileMark colour={k} className={s.face} />}
                {(holder || !over) && (
                  <span className={s.gain} data-side={holder} data-wait={(!holder && !ok) || undefined}>
                    {holder === "you" ? "You" : holder ? "CPU" : `+${gains[k]}`}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint={
          <>
            First to {need} of {st.total} squares wins. <span className={s.keys}>Keys 1–6 pick a colour.</span>
          </>
        }
        summary={outcome?.result === "win" ? `600 for the win + ${outcome.points - 600} for the ${st.you - st.ai}-square margin` : outcome?.result === "draw" ? "400 for a draw" : `5 per square you held (${st.you})`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
