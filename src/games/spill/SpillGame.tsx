"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, colourOf, COLOURS, createSetup, gain, isOver, legalColours, majority, N, NEIGHBOURS, pick, ROCK, scoreGame, type State, winner, YOU } from "./logic";
import { SPILL_COLOURS, SPILL_GLYPHS, SPILL_NAMES } from "./palette";
import { SPILL_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Spill.module.css";

export function SpillGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("spill");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>(setup.state);
  /** The squares the last pick soaked up, in flood order (for the ripple). */
  const [fresh, setFresh] = useState<Map<number, number>>(new Map());
  const [hover, setHover] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = isOver(st);
  const w = winner(st);
  const outcome = over ? scoreGame(st) : null;
  useDuelEndSound(outcome?.result);
  const need = majority(st);
  const yourTurn = st.turn === YOU && !over;
  const options = useMemo(() => (yourTurn ? new Set(legalColours(st)) : new Set<number>()), [st, yourTurn]);
  const gains = useMemo(() => Array.from({ length: COLOURS }, (_, k) => (options.has(k) ? gain(st, k) : 0)), [st, options]);
  /** Squares that the hovered colour would soak up, for the preview. */
  const preview = useMemo(() => {
    if (hover === null || !options.has(hover)) return new Set<number>();
    const out = new Set<number>();
    const queue: number[] = [];
    for (let i = 0; i < N * N; i++) if (st.owner[i] === YOU) queue.push(i);
    for (let q = 0; q < queue.length; q++)
      for (const j of NEIGHBOURS[queue[q]!]!)
        if (!out.has(j) && st.owner[j] === 0 && st.colour[j] === hover) (out.add(j), queue.push(j));
    return out;
  }, [hover, options, st]);

  const choose = useCallback((from: State, k: number) => {
    const r = pick(from, k);
    setSt(r.state);
    setFresh(new Map(r.added.map((i, n) => [i, n])));
    sfx.whoosh();
    if (r.added.length) for (let n = 0; n < Math.min(4, Math.ceil(r.added.length / 4)); n++) window.setTimeout(() => sfx.pop(), 120 + n * 90);
  }, []);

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

  useAiTurn(st.turn === AI && !over, () => choose(st, aiMove(st, setup.aiSeed, "normal")), 700, st);

  const finish = useCallback(() => {
    if (finished.current || !outcome) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [outcome, onFinish]);

  /** Inset outline on the sides of a patch square that face outside its patch. */
  const edge = (i: number) => {
    const o = st.owner[i];
    if (!o) return undefined;
    const r = Math.floor(i / N);
    const c = i % N;
    const col = o === YOU ? "#fffdf6" : "#14161d";
    const wpx = o === YOU ? 2 : 3;
    // A 1px halo of the square's own colour closes the gaps, so a patch reads as one blob.
    const sh: string[] = [`0 0 0 1px ${SPILL_COLOURS[st.colour[i]!]}`];
    if (r === 0 || st.owner[i - N] !== o) sh.push(`inset 0 ${wpx}px 0 ${col}`);
    if (r === N - 1 || st.owner[i + N] !== o) sh.push(`inset 0 -${wpx}px 0 ${col}`);
    if (c === 0 || st.owner[i - 1] !== o) sh.push(`inset ${wpx}px 0 0 ${col}`);
    if (c === N - 1 || st.owner[i + 1] !== o) sh.push(`inset -${wpx}px 0 0 ${col}`);
    return sh.join(", ");
  };

  const yourK = colourOf(st, YOU);
  const aiK = colourOf(st, AI);

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={SPILL_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={over} result={outcome?.result} turn={st.turn === YOU ? "you" : "ai"} text={over ? (w === YOU ? `You win ${st.you}–${st.ai}` : w === AI ? `Computer wins ${st.ai}–${st.you}` : "Draw") : "Pick a colour"} />} score={outcome?.points ?? 0} timer={null} />
      <DuelTally you={st.you} ai={st.ai} turn={over ? "over" : st.turn === YOU ? "you" : "ai"} youMark={<span className={s.mark} style={{ background: SPILL_COLOURS[yourK] }} data-side="you" />} aiMark={<span className={s.mark} style={{ background: SPILL_COLOURS[aiK] }} data-side="ai" />} bar={st.you / (st.you + st.ai)} />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="spill" data-turn={over ? "over" : st.turn === YOU ? "you" : "ai"} data-you={st.you} data-ai={st.ai} style={{ "--n": N } as React.CSSProperties}>
          {st.colour.map((k, i) => {
            const o = st.owner[i];
            const n = fresh.get(i);
            return (
              <button
                key={i}
                type="button"
                tabIndex={-1}
                className={s.sq}
                data-rock={k === ROCK || undefined}
                data-owner={o === YOU ? "you" : o === AI ? "ai" : undefined}
                data-preview={preview.has(i) || undefined}
                data-fresh={n !== undefined || undefined}
                disabled={k === ROCK || o !== 0 || !options.has(k)}
                onClick={() => tapColour(k)}
                onPointerEnter={() => k !== ROCK && o === 0 && options.has(k) && setHover(k)}
                onPointerLeave={() => setHover(null)}
                style={k === ROCK ? undefined : { background: SPILL_COLOURS[k], boxShadow: edge(i), animationDelay: n !== undefined ? `${Math.min(n, 30) * 22}ms` : undefined }}
                aria-label={k === ROCK ? "Rock" : `${SPILL_NAMES[k]}${o === YOU ? ", yours" : o === AI ? ", computer's" : ""}`}
              />
            );
          })}
        </div>
        <DuelBanner result={outcome?.result} sub={over ? `${st.you} squares to ${st.ai}` : undefined} />
      </div>
      <div className={s.palette} role="group" aria-label="Pick a colour" data-testid="spill-palette">
        {SPILL_COLOURS.map((col, k) => {
          const ok = options.has(k);
          const tag = k === yourK ? "You" : k === aiK ? "CPU" : null;
          return (
            <button
              key={k}
              type="button"
              className={s.swatch}
              data-colour={k}
              data-gain={ok ? gains[k] : undefined}
              data-tag={tag ?? undefined}
              disabled={!ok}
              onClick={() => tapColour(k)}
              onPointerEnter={() => ok && setHover(k)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => ok && setHover(k)}
              onBlur={() => setHover(null)}
              style={{ "--c": col } as React.CSSProperties}
              aria-label={`${SPILL_NAMES[k]}${ok ? `, gains ${gains[k]}` : tag === "You" ? ", your colour" : tag ? ", the computer's colour" : ""}`}
            >
              <span className={s.glyph} aria-hidden>{SPILL_GLYPHS[k]}</span>
              <span className={s.gain}>{ok ? `+${gains[k]}` : tag ?? ""}</span>
            </button>
          );
        })}
      </div>
      <DuelFooter
        over={over}
        onFinish={finish}
        hint={`First to ${need} of ${st.total} squares wins. Keys 1–6 pick a colour.`}
        summary={outcome?.result === "win" ? `600 for the win + ${outcome.points - 600} for the ${st.you - st.ai}-square margin` : outcome?.result === "draw" ? "400 for a draw" : `5 per square you held (${st.you})`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
