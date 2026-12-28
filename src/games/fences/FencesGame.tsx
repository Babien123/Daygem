"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useDuelEndSound } from "@/games/kit/Duel";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import type { GameViewProps } from "@/platform/types";
import { Pig, Sheep } from "./Animals";
import { AI, aiMove, BOXES, createBoard, draw, EDGES, edgeEnds, H, H_EDGES, isOver, isSafe, scoreGame, type State, W, YOU } from "./logic";
import { FENCES_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Fences.module.css";

const GAP = 100;
const PAD = 30;
const TOP = 46;
const VW = W * GAP + PAD * 2;
const VH = H * GAP + TOP + 22;
const px = (x: number) => PAD + x * GAP;
const py = (y: number) => TOP + y * GAP;

export function FencesGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("fences");
  const initial = useMemo(() => createBoard(seed), [seed]);
  const preset = useMemo(() => new Set(initial.edges.flatMap((d, e) => (d ? [e] : []))), [initial]);
  const [st, setSt] = useState<State>(initial);
  const [turn, setTurn] = useState<1 | 2>(YOU);
  const [by, setBy] = useState<(0 | 1 | 2)[]>(() => Array(EDGES).fill(0));
  const [last, setLast] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [note, setNote] = useState<{ n: number; text: string } | null>(null);
  const [bursts, burst] = useBursts();
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const over = isOver(st);
  const outcome = scoreGame(st);
  useDuelEndSound(over ? outcome.result : null);

  const apply = (e: number, p: 1 | 2) => {
    const r = draw(st, e, p);
    setSt(r.state);
    setBy((b) => b.map((x, i) => (i === e ? p : x)));
    setLast(e);
    sfx.place();
    if (r.closed.length) {
      if (p === YOU) sfx.coin();
      else sfx.back();
      for (const b of r.closed) burst({ x: (px((b % W) + 0.5) * 100) / VW, y: (py(Math.floor(b / W) + 0.5) * 100) / VH, tone: p === YOU ? "great" : "bad", sparks: 12, spread: 62 });
      if (p === YOU && !isOver(r.state)) setNote({ n: performance.now(), text: `+${r.closed.length} plot${r.closed.length > 1 ? "s" : ""}. Go again` });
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

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const hoverRisky = hover !== null && !isSafe(st, hover) && !st.edges[hover];

  const fence = (e: number) => {
    const drawn = st.edges[e];
    if (!drawn && hover !== e) return null;
    const who = !drawn ? (hoverRisky ? "risky" : "ghost") : preset.has(e) ? "preset" : by[e] === YOU ? "you" : "ai";
    const [[x1, y1], [x2, y2]] = edgeEnds(e);
    return <Rails key={`${e}${drawn ? "" : "g"}`} at={[px(x1), py(y1), px(x2), py(y2)]} who={who} last={last === e} />;
  };

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={FENCES_TIPS} onClose={() => setTips(false)} />}
      <GameHud
        round={outcome.you}
        rounds={BOXES}
        label="Your plots"
        prompt={<DuelPrompt over={over} result={outcome.result} turn={turn === YOU ? "you" : "ai"} text={over ? (outcome.result === "win" ? `You win ${outcome.you}–${outcome.ai}` : outcome.result === "draw" ? "A draw, 8–8" : `Computer wins ${outcome.ai}–${outcome.you}`) : "Your fence"} />}
        score={outcome.points}
      />
      <DuelTally
        you={<span data-testid="you-plots">{outcome.you}</span>}
        ai={<span data-testid="ai-plots">{outcome.ai}</span>}
        turn={over ? "over" : turn === YOU ? "you" : "ai"}
        youMark={<Face who="you" />}
        aiMark={<Face who="ai" />}
        bar={0.5 + (outcome.you - outcome.ai) / (BOXES * 2)}
      />

      <div className={d.boardWrap} style={{ "--ratio": VW / VH } as React.CSSProperties}>
        <div className={s.frame}>
          <svg className={s.board} viewBox={`0 0 ${VW} ${VH}`} data-testid="fences-board" data-turn={over ? "over" : turn === YOU ? "you" : "ai"} data-result={over ? outcome.result : undefined} onPointerLeave={() => setHover(null)}>
            {st.boxes.map((o, b) => {
              const [c, r] = [b % W, Math.floor(b / W)];
              return (
                <g key={b} data-box={b} data-owner={o === YOU ? "you" : o === AI ? "ai" : undefined}>
                  <rect className={s.grass} data-alt={(c + r) % 2 || undefined} x={px(c)} y={py(r)} width={GAP} height={GAP} />
                  {TUFTS[b % TUFTS.length]!.map(([tx, ty]) => (
                    <path key={`${tx}`} className={s.tuft} d={`M${px(c) + tx} ${py(r) + ty}l-3-8M${px(c) + tx} ${py(r) + ty}v-10M${px(c) + tx} ${py(r) + ty}l3-8`} />
                  ))}
                  {o !== 0 && <rect className={s.plot} x={px(c) + 6} y={py(r) + 4} width={GAP - 12} height={GAP - 10} rx="12" />}
                </g>
              );
            })}
            {/* Where a fence can still be built. */}
            {Array.from({ length: EDGES }, (_, e) => {
              if (st.edges[e]) return null;
              const [[x1, y1], [x2, y2]] = edgeEnds(e);
              return <line key={e} className={s.open} x1={px(x1)} y1={py(y1)} x2={px(x2)} y2={py(y2)} />;
            })}
            {/* From the back to the front, so that what stands nearer covers what is behind it. */}
            {Array.from({ length: H + 1 }, (_, r) => (
              <g key={r}>
                {r > 0 && Array.from({ length: W + 1 }, (_, c) => fence(H_EDGES + (r - 1) * (W + 1) + c))}
                {r > 0 &&
                  st.boxes.slice((r - 1) * W, r * W).map((o, c) =>
                    o === 0 ? null : (
                      <g key={`a${c}`} transform={`translate(${px(c) + 52} ${py(r - 1) + 56}) scale(1.22)`}>
                        <ellipse className={s.shade} cx="2" cy="22" rx="22" ry="5" />
                        <g className={s.animal} data-who={o === YOU ? "you" : "ai"} style={{ "--k": (r * 5 + c * 3) % 7 } as React.CSSProperties}>
                          {o === YOU ? <Sheep /> : <Pig />}
                        </g>
                      </g>
                    ),
                  )}
                {Array.from({ length: W }, (_, c) => fence(r * W + c))}
                {Array.from({ length: W + 1 }, (_, c) => (
                  <Post key={`p${c}`} x={px(c)} y={py(r)} />
                ))}
              </g>
            ))}
            {/* Hit areas: each fence owns the diamond between its two posts and the plot centres beside it. */}
            {Array.from({ length: EDGES }, (_, e) => {
              if (st.edges[e]) return null;
              const [[x1, y1], [x2, y2]] = edgeEnds(e);
              const horizontal = y1 === y2;
              const mx = px((x1 + x2) / 2);
              const my = py((y1 + y2) / 2);
              const pts = horizontal
                ? `${px(x1)},${my} ${mx},${my - GAP / 2} ${px(x2)},${my} ${mx},${my + GAP / 2}`
                : `${mx},${py(y1)} ${mx + GAP / 2},${my} ${mx},${py(y2)} ${mx - GAP / 2},${my}`;
              return (
                <polygon
                  key={`h${e}`}
                  className={s.hit}
                  points={pts}
                  data-edge={e}
                  role="button"
                  aria-label={`Fence ${e}`}
                  tabIndex={turn === YOU && !over ? 0 : -1}
                  onPointerEnter={(ev) => ev.pointerType === "mouse" && turn === YOU && setHover(e)}
                  onFocus={(ev) => ev.currentTarget.matches(":focus-visible") && setHover(e)}
                  onClick={() => pick(e)}
                  onKeyDown={(k) => (k.key === "Enter" || k.key === " ") && pick(e)}
                />
              );
            })}
          </svg>
          <Bursts bursts={bursts} />
        </div>
        <DuelToast note={note} />
        <DuelBanner result={over ? outcome.result : null} sub={over ? (outcome.result === "loss" ? `The computer claimed ${outcome.ai} of ${BOXES} plots` : `You claimed ${outcome.you} of ${BOXES} plots`) : undefined} />
      </div>

      <DuelFooter
        over={over}
        onFinish={finish}
        hint={hoverRisky ? "Careful: that fence leaves a plot with three sides." : "Close a plot's fourth side to claim it and go again."}
        summary={`${outcome.you} plot${outcome.you === 1 ? "" : "s"} × 50${outcome.result === "win" ? " + 400 for the win" : outcome.result === "draw" ? " + 200 for the draw" : ""}`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}

/** Tufts of grass, four different plots of them. */
const TUFTS: [number, number][][] = [
  [[24, 40], [74, 84]],
  [[66, 34], [30, 82]],
  [[80, 52], [22, 66]],
  [[46, 30], [78, 78]],
];

/** Two rails between two posts, seen a little from above: along the board both show, away from you they line up as one. */
function Rails({ at: [x1, y1, x2, y2], who, last }: { at: [number, number, number, number]; who: string; last: boolean }) {
  return (
    <g className={s.rails} data-who={who} data-last={last || undefined}>
      {y1 === y2 ? (
        <>
          <rect className={s.shade} x={x1 + 4} y={y1 + 2} width={x2 - x1 - 8} height="7" rx="3.5" />
          {[-25, -11].map((h) => (
            <g key={h}>
              <rect className={s.railLo} x={x1} y={y1 + h + 2} width={x2 - x1} height="9" rx="4" />
              <rect className={s.rail} x={x1} y={y1 + h} width={x2 - x1} height="7" rx="3.5" />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect className={s.shade} x={x1 + 3} y={y1 - 6} width="8" height={y2 - y1 + 4} rx="4" />
          <rect className={s.railLo} x={x1 - 5} y={y1 - 24} width="11" height={y2 - y1 + 14} rx="4" />
          <rect className={s.rail} x={x1 - 5} y={y1 - 24} width="7" height={y2 - y1 + 10} rx="3.5" />
        </>
      )}
    </g>
  );
}

function Post({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse className={s.shade} cx={x + 2} cy={y + 3} rx="12" ry="5" />
      <path d={`M${x - 8} ${y - 32}v32c0 5 16 5 16 0v-32z`} fill="#e9c78d" />
      <path d={`M${x + 1} ${y - 32}v35.6c4-.3 7-1.5 7-3.6v-32z`} fill="#b98446" />
      <ellipse cx={x} cy={y - 32} rx="8" ry="4" fill="#fff0cf" />
    </g>
  );
}

function Face({ who }: { who: "you" | "ai" }) {
  return (
    <svg className={s.face} viewBox="-28 -21 56 44" aria-hidden>
      {who === "you" ? <Sheep /> : <Pig />}
    </svg>
  );
}
