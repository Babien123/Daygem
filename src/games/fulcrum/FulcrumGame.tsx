"use client";

import { type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Ball, Bar, Shades, Solid } from "@/games/kit/estimation-art";
import { Aside } from "@/games/kit/estimation-kit";
import { judgedParts } from "@/games/kit/estimationScore";
import { svgPoint, useEstimationRounds } from "@/games/kit/estimation-rounds";
import ui from "@/games/kit/EstimationUi.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { useSize } from "@/games/kit/useSize";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { BigTop } from "./BigTop";
import { BAR_X0, BAR_X1, BAR_Y, barTilt, createRounds, hang, type Mark, type Pt, ROUND_MS, ROUNDS, scoreMark, VIEW_H, VIEW_W } from "./logic";
import s from "./Fulcrum.module.css";

type Phase = "ask" | "reveal";

const d = (pts: readonly Pt[]) => `M${pts.map(([x, y]) => `${x} ${y}`).join(" L")}Z`;
const clampBar = (x: number) => Math.max(BAR_X0, Math.min(BAR_X1, x));
/** The board shows a little less than the whole drawing, so everything on it is bigger. On a tall board the bar stands lower. */
const VIEW = { bar: "6 17 108 66", tallBar: "6 4 108 66", shape: "3 1 114 98" };
/** Where the floor of the ring is. */
const FLOOR = { bar: BAR_Y + 11.4, shape: 96 };

/** The wedge the bar rests on. */
const wedge = (x: number) => `M${x} ${BAR_Y + 2} L${x + 5.6} ${BAR_Y + 11.4} H${x - 5.6} Z`;

export function FulcrumGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const flow = useEstimationRounds<Mark>(ROUNDS, onFinish);
  const { index } = flow;
  const [phase, setPhase] = useState<Phase>("ask");
  const [held, setHeld] = useState<Pt | null>(null);
  const phaseRef = useRef<Phase>("ask");
  const askedAt = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef<number | null>(null);
  const [boardRef, { w, h }] = useSize();
  const id = useId().replace(/:/g, "");
  const r = rounds[index]!;
  const view = VIEW[r.type === "bar" && h > w ? "tallBar" : r.type];

  useEffect(() => {
    askedAt.current = performance.now();
  }, []);

  const lock = useCallback(
    (at: Pt | null) => {
      if (phaseRef.current !== "ask") return;
      flow.record(scoreMark(r, at, performance.now() - askedAt.current, flow.streak()));
      phaseRef.current = "reveal";
      setPhase("reveal");
      dragging.current = null;
      if (at) sfx.place();
    },
    [r, flow],
  );
  const lockRef = useRef(lock);
  lockRef.current = lock;

  useEffect(() => {
    if (phase !== "ask") return;
    const id = window.setTimeout(() => {
      sfx.timeUp();
      lockRef.current(null);
    }, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [phase, index]);

  const next = useCallback(() => {
    if (phaseRef.current !== "reveal") return;
    if (flow.advance()) {
      askedAt.current = performance.now();
      phaseRef.current = "ask";
      setPhase("ask");
      setHeld(null);
    }
  }, [flow]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && phaseRef.current === "reveal") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next]);

  const pick = (e: ReactPointerEvent): Pt | null => {
    const p = svgPoint(svgRef.current, e.clientX, e.clientY);
    if (!p) return null;
    return r.type === "bar" ? [clampBar(p.x), BAR_Y] : [Math.max(0, Math.min(VIEW_W, p.x)), Math.max(0, Math.min(VIEW_H, p.y))];
  };
  const onDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (phaseRef.current !== "ask" || e.button !== 0) return;
    const p = pick(e);
    if (!p) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* synthetic pointer */
    }
    dragging.current = e.pointerId;
    setHeld(p);
    sfx.select(1);
  };
  const onMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId || phaseRef.current !== "ask") return;
    const p = pick(e);
    if (p) setHeld(p);
  };
  const onUp = (e: ReactPointerEvent<SVGSVGElement>) => {
    if (dragging.current !== e.pointerId) return;
    dragging.current = null;
    lock(pick(e) ?? held);
  };

  const res = phase === "reveal" ? flow.current : undefined;
  const mark = res ? res.at : held;
  const markHue = !res ? "ruby" : res.tier === "miss" ? "ruby" : res.tier === "off" ? "gold" : "green";

  let board: ReactNode;
  if (r.type === "bar") {
    const pivot = res?.at ? res.at[0] : null;
    const tilt = pivot !== null ? barTilt(r.balance, pivot) : 0;
    board = (
      <>
        {/* Before you choose, the bar lies on two blocks. */}
        {!res && !mark && [BAR_X0 + 5, BAR_X1 - 5].map((x) => <rect key={x} x={x - 3.4} y={BAR_Y + 1.4} width={6.8} height={10} rx={1.2} className={s.block} />)}
        <g className={s.bar} data-swing={res ? "" : undefined} style={pivot !== null ? ({ transformOrigin: `${pivot}px ${BAR_Y}px`, "--deg": tilt } as CSSProperties) : undefined}>
          <Bar id={id} hue="ivory" x={BAR_X0} y={BAR_Y} deg={0} len={BAR_X1 - BAR_X0} width={3.4} />
          {Array.from({ length: 9 }, (_, i) => (
            <line key={i} x1={BAR_X0 + ((i + 1) * (BAR_X1 - BAR_X0)) / 10} x2={BAR_X0 + ((i + 1) * (BAR_X1 - BAR_X0)) / 10} y1={BAR_Y - 0.4} y2={BAR_Y + 1} className={s.notch} />
          ))}
          {r.discs.map((c) => (
            <g key={c.x}>
              <Ball id={id} hue="gold" x={c.x} y={BAR_Y - 1.6 - c.r} r={c.r} />
              <circle cx={c.x} cy={BAR_Y - 1.6 - c.r} r={c.r * 0.55} className={s.core} />
            </g>
          ))}
        </g>
        {mark && (
          <g className={res ? undefined : s.grab}>
            {!res && <circle cx={mark[0]} cy={BAR_Y + 5} r={9.5} className={s.halo} />}
            <path d={wedge(mark[0])} className={s.wedge} data-hue={markHue} />
          </g>
        )}
        {res && (
          <g className={s.truthBar}>
            <line x1={r.balance} x2={r.balance} y1={BAR_Y - 30} y2={BAR_Y + 2} className={s.plumb} />
            <path d={wedge(r.balance)} className={s.wedge} data-hue="truth" />
          </g>
        )}
      </>
    );
  } else {
    const h = res?.at ? hang(r.poly, r.centroid, res.at[0], res.at[1]) : null;
    const [cx, cy] = r.centroid;
    board = (
      <>
        {/* The string it hangs from, up to the ceiling. */}
        {res?.at && h && <line x1={res.at[0] + h.tx} x2={res.at[0] + h.tx} y1={-300} y2={res.at[1] + h.ty} className={s.string} />}
        <g
          className={s.shapeWrap}
          data-swing={h ? "" : undefined}
          style={h && res?.at ? ({ transformOrigin: `${res.at[0]}px ${res.at[1]}px`, "--deg": h.deg, "--s": h.scale, "--mx": h.tx, "--my": h.ty } as CSSProperties) : undefined}
        >
          <path d={d(r.poly)} className={s.under} transform="translate(1.2 2.6)" />
          <Solid id={id} hue="gold" d={d(r.poly)} className={s.shape} />
          {res && (
            <>
              {res.at && <line x1={res.at[0]} y1={res.at[1]} x2={cx} y2={cy} className={s.plumb} />}
              <circle cx={cx} cy={cy} r={6} className={s.ring} />
              <g className={s.truth}>
                <circle cx={cx} cy={cy} r={3.6} className={s.truthRim} />
                <circle cx={cx} cy={cy} r={2.4} fill="#fff" />
              </g>
            </>
          )}
          {mark && (
            <g className={res ? undefined : s.grab}>
              {!res && <circle cx={mark[0]} cy={mark[1]} r={8} className={s.halo} />}
              <circle cx={mark[0]} cy={mark[1]} r={3.9} fill="#fff" />
              <Ball id={id} hue={markHue} x={mark[0]} y={mark[1]} r={3.1} />
            </g>
          )}
        </g>
      </>
    );
  }

  const prompt = res ? (
    res.points > 0 ? (
      <PointsLine points={res.points} parts={judgedParts(res)} multiplier={res.multiplier} />
    ) : (
      <PointsLine points={0} parts={[]} multiplier={1} missText={res.at === null ? "Time's up · +0" : "+0 · way off"} />
    )
  ) : r.type === "bar" ? (
    <span>
      Where does the bar <span className={ui.target}>balance</span>?
    </span>
  ) : (
    <span>
      Tap its <span className={ui.target}>balance point</span>
    </span>
  );

  const detail = !res ? "" : res.at === null ? "no mark" : r.type === "bar" ? (Math.abs(res.off) < 0.05 ? "dead on" : `${Math.abs(res.off).toFixed(1)}% ${res.off < 0 ? "left" : "right"}`) : `${res.off.toFixed(1)}% off`;

  return (
    <div className={ui.game} data-testid="fulcrum">
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={flow.score} timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null} />
      <div className={ui.split}>
        <div
          ref={boardRef}
          className={`${k.stage} ${ui.board} ${s.board}`}
          data-tier={res?.tier}
          data-testid="fulcrum-stage"
          data-phase={phase}
          data-type={r.type}
          data-tx={r.type === "bar" ? r.balance : r.centroid[0]}
          data-ty={r.type === "bar" ? BAR_Y : r.centroid[1]}
        >
          <BigTop view={view} floor={FLOOR[r.type]} />
          {res?.tier === "perfect" && <span className={ui.flash} />}
          <svg
            ref={svgRef}
            viewBox={view}
            className={ui.svg}
            data-press={!res || undefined}
            key={index}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            data-testid="fulcrum-board"
          >
            <Shades id={id} hues={["ivory", "gold", "ruby", "green"]} />
            <g className={s.come}>{board}</g>
          </svg>
        </div>
        <Aside
          goal={
            r.type === "bar" ? (
              <>
                <b data-words>Balance the bar</b>
                Bigger disc, more weight
              </>
            ) : (
              <>
                <b data-words>Balance point</b>
                It hangs from your pin. Make it hang still.
              </>
            )
          }
          hint={
            r.type === "bar" ? (
              <>
                <span className={s.phone}>Bigger disc, more weight. </span>The bar itself weighs nothing.
              </>
            ) : index === 1 ? (
              <>
                <span className={s.phone}>It hangs from your pin. Make it hang still.</span>
                <span className={s.wide}>Press, slide to adjust, let go to drop the pin.</span>
              </>
            ) : (
              "Press, slide to adjust, let go to drop the pin."
            )
          }
          result={res ? { tier: res.tier, detail } : null}
          next={res ? { text: index + 1 < ROUNDS ? "Next" : "See results", onClick: next, testId: "fulcrum-next" } : null}
        />
      </div>
    </div>
  );
}
