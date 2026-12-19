"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import type { GameViewProps } from "@/platform/types";
import { AI, aiMove, BOXES, createBoard, draw, EDGES, edgeEnds, H, isOver, isSafe, scoreGame, type State, W, YOU } from "./logic";
import { FENCES_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Fences.module.css";

const GAP = 100;
const PAD = 26;
const VW = W * GAP + PAD * 2;
const VH = H * GAP + PAD * 2;
const px = (x: number) => PAD + x * GAP;

export function FencesGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("fences");
  const initial = useMemo(() => createBoard(seed), [seed]);
  const preset = useMemo(() => new Set(initial.edges.flatMap((d, e) => (d ? [e] : []))), [initial]);
  const [st, setSt] = useState<State>(initial);
  const [turn, setTurn] = useState<1 | 2>(YOU);
  const [by, setBy] = useState<(0 | 1 | 2)[]>(() => Array(EDGES).fill(0));
  const [last, setLast] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [note, setNote] = useState<{ n: number; text: string; tone: "you" | "ai" } | null>(null);
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = isOver(st);
  const outcome = scoreGame(st);
  // The board is decided: a fanfare, a shrug or a low note.
  const endResult = over ? outcome?.result : null;
  useEffect(() => {
    if (!endResult) return;
    const id = window.setTimeout(() => (endResult === "win" ? sfx.solved() : endResult === "draw" ? sfx.near() : sfx.wrong()), 500);
    return () => window.clearTimeout(id);
  }, [endResult]);

  const apply = (e: number, p: 1 | 2) => {
    const r = draw(st, e, p);
    setSt(r.state);
    setBy((b) => b.map((x, i) => (i === e ? p : x)));
    setLast(e);
    sfx.place();
    if (r.closed.length) {
      if (p === YOU) sfx.coin();
      else sfx.back();
      if (p === YOU && !isOver(r.state)) setNote({ n: performance.now(), text: `+${r.closed.length} plot${r.closed.length > 1 ? "s" : ""}. Go again`, tone: "you" });
    } else setTurn(p === YOU ? AI : YOU);
  };

  const pick = (e: number) => {
    if (turn !== YOU || over || st.edges[e]) return;
    setHover(null);
    apply(e, YOU);
  };

  useEffect(() => {
    if (turn !== AI || over) return;
    const chained = last !== null && by[last] === AI;
    const id = window.setTimeout(() => apply(aiMove(st, seed), AI), chained ? 380 : 650);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [turn, st, over]);

  const finish = () => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Enter" && over && finish();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const prompt = over ? (
    <span className={s[`res_${outcome.result}`]}>{outcome.result === "win" ? `You win ${outcome.you}–${outcome.ai}` : outcome.result === "draw" ? "A draw, 8–8" : `Computer wins ${outcome.ai}–${outcome.you}`}</span>
  ) : turn === YOU ? (
    "Your fence"
  ) : (
    <span className={s.thinking}>Computer is building</span>
  );

  const hoverRisky = hover !== null && !isSafe(st, hover) && !st.edges[hover];

  return (
    <div className={s.game}>
      {tips && <FirstTimeTips tips={FENCES_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={outcome.you} rounds={BOXES} label="Your plots" prompt={prompt} score={outcome.points} timer={null} />

      <div className={s.tally}>
        <span className={s.side} data-who="you" data-active={(turn === YOU && !over) || undefined}>
          You <b className="num" data-testid="you-plots">{outcome.you}</b>
        </span>
        <span className={s.pips} aria-hidden>
          {st.boxes.map((_, i) => {
            const you = i < outcome.you;
            const ai = i >= BOXES - outcome.ai;
            return <span key={i} data-who={you ? "you" : ai ? "ai" : undefined} />;
          })}
        </span>
        <span className={s.side} data-who="ai" data-active={(turn === AI && !over) || undefined}>
          <b className="num" data-testid="ai-plots">{outcome.ai}</b> Computer
        </span>
      </div>

      <div className={s.stage}>
        <svg className={s.board} viewBox={`0 0 ${VW} ${VH}`} data-testid="fences-board" data-turn={over ? "over" : turn === YOU ? "you" : "ai"} onPointerLeave={() => setHover(null)}>
          {st.boxes.map((o, b) => {
            const x = px(b % W);
            const y = px(Math.floor(b / W));
            return (
              <g key={b} data-box={b} data-owner={o === YOU ? "you" : o === AI ? "ai" : undefined}>
                {o !== 0 && (
                  <>
                    <rect className={s.plot} data-who={o === YOU ? "you" : "ai"} x={x + 7} y={y + 7} width={GAP - 14} height={GAP - 14} rx="10" />
                    <text className={s.plotMark} x={x + GAP / 2} y={y + GAP / 2 + 9} textAnchor="middle">
                      {o === YOU ? "You" : "CPU"}
                    </text>
                  </>
                )}
              </g>
            );
          })}
          {Array.from({ length: EDGES }, (_, e) => {
            const [[x1, y1], [x2, y2]] = edgeEnds(e);
            const drawn = st.edges[e];
            const who = preset.has(e) ? "preset" : by[e] === YOU ? "you" : by[e] === AI ? "ai" : undefined;
            return (
              <line
                key={`l${e}`}
                className={s.fence}
                data-drawn={drawn || undefined}
                data-who={who}
                data-last={last === e || undefined}
                data-hover={(!drawn && hover === e) || undefined}
                data-risky={(!drawn && hover === e && hoverRisky) || undefined}
                x1={px(x1)}
                y1={px(y1)}
                x2={px(x2)}
                y2={px(y2)}
              />
            );
          })}
          {Array.from({ length: (W + 1) * (H + 1) }, (_, k) => (
            <circle key={`p${k}`} className={s.post} cx={px(k % (W + 1))} cy={px(Math.floor(k / (W + 1)))} r="7" />
          ))}
          {/* Hit areas: each fence owns the diamond between its two posts and the plot centres beside it. */}
          {Array.from({ length: EDGES }, (_, e) => {
            if (st.edges[e]) return null;
            const [[x1, y1], [x2, y2]] = edgeEnds(e);
            const horizontal = y1 === y2;
            const mx = px((x1 + x2) / 2);
            const my = px((y1 + y2) / 2);
            const pts = horizontal
              ? `${px(x1)},${my} ${mx},${my - GAP / 2} ${px(x2)},${my} ${mx},${my + GAP / 2}`
              : `${mx},${px(y1)} ${mx + GAP / 2},${my} ${mx},${px(y2)} ${mx - GAP / 2},${my}`;
            return (
              <polygon
                key={`h${e}`}
                className={s.hit}
                points={pts}
                data-edge={e}
                role="button"
                aria-label={`Fence ${e}`}
                tabIndex={turn === YOU && !over ? 0 : -1}
                onPointerEnter={() => turn === YOU && setHover(e)}
                onClick={() => pick(e)}
                onKeyDown={(k) => (k.key === "Enter" || k.key === " ") && pick(e)}
              />
            );
          })}
        </svg>
        {note && (
          <span key={note.n} className={s.toast} data-tone={note.tone} role="status">
            {note.text}
          </span>
        )}
      </div>

      <div className={s.footer}>
        {over ? (
          <>
            <span className={s.hint}>
              {outcome.you} plot{outcome.you === 1 ? "" : "s"} × 50{outcome.result === "win" ? " + 400 for the win" : outcome.result === "draw" ? " + 200 for the draw" : ""}
            </span>
            <button type="button" className={s.next} onClick={finish} ref={focusNoScroll}>
              See results →
            </button>
          </>
        ) : (
          <span className={s.hint}>{hoverRisky ? "Careful: that fence leaves a plot with three sides." : "Close a plot's fourth side to claim it and go again."}</span>
        )}
      </div>
      <div className={s.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
