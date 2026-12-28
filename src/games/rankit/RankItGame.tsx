"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { FLAG_COUNTRIES } from "@/games/flags/data";
import { flagRatio, flagSrc } from "@/games/flags/Flag";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, formatValue, type Item, type Metric, METRIC_LABEL, type Ranking, ROUND_MS, ROUNDS, scoreOrder } from "./logic";
import s from "./RankIt.module.css";

type Phase = "sort" | "reveal";
const HUE: HueId[] = ["blue", "pink", "teal", "indigo", "ember"];
const FLAG = new Map(FLAG_COUNTRIES.map((c) => [c.name, c.c]));

function MiniFlag({ country }: { country: string }) {
  const code = FLAG.get(country);
  // Greenland is in the area rounds, but not among the UN's members whose flags the site has.
  if (!code)
    return (
      <svg className={s.flag} viewBox="0 0 18 12" style={{ ["--r" as string]: 1.5 }} aria-hidden>
        <path fill="#fff" d="M0 0h18v12H0z" />
        <path fill="#d00c33" d="M0 6h18v6H0zm3 0a4 4 0 0 0 8 0 4 4 0 0 0-8 0" />
      </svg>
    );
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={s.flag} src={flagSrc(code)} alt="" draggable={false} style={{ ["--r" as string]: flagRatio(code) }} />;
}

/** What is being measured: a crowd, or a piece of land with a ruler along it. */
function Emblem({ metric, className }: { metric: Metric; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 80" aria-hidden>
      {metric === "population" ? (
        [
          [24, 30, "#ff9ac6"],
          [96, 30, "#8fe9ff"],
          [42, 24, "#ffd34e"],
          [78, 24, "#7ee0a8"],
          [60, 30, "#fff"],
        ].map(([x, y, c]) => (
          <g key={x} fill={c as string} transform={`translate(${x} ${y})`}>
            <circle r="11" />
            <path d="M-18 50V31a18 17 0 0 1 36 0v19Z" />
          </g>
        ))
      ) : (
        <>
          <path d="M16 40C12 22 30 6 48 12c12-10 30-6 34 6 16-2 26 12 20 26 6 14-8 24-20 20-10 12-28 10-34 0-14 6-34-6-32-24Z" fill="#2f9d6c" transform="translate(0 5)" />
          <path d="M16 38C12 20 30 4 48 10c12-10 30-6 34 6 16-2 26 12 20 26 6 14-8 24-20 20-10 12-28 10-34 0-14 6-34-6-32-24Z" fill="#46dc8e" />
          <path d="M60 6c10-2 20 2 22 10 16-2 26 12 20 26 6 14-8 24-20 20-6 7-15 9-22 7 10-18 10-44 0-63Z" fill="#7ff0b4" />
          <path d="M24 38h72M24 30v16M96 30v16" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
          <path d="M42 34v8M60 32v12M78 34v8" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}

export function RankItGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("sort");
  const [order, setOrder] = useState<Item[]>(rounds[0]!.items);
  const [drag, setDrag] = useState<{ from: number; dy: number; row: number } | null>(null);
  const [results, setResults] = useState<Ranking[]>([]);
  const resultsRef = useRef<Ranking[]>([]);
  const orderRef = useRef<Item[]>(rounds[0]!.items);
  const startY = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;
  const truth = useMemo(() => [...r.items].sort((a, b) => b.value - a.value), [r]);

  const lock = useCallback(() => {
    if (resultsRef.current.length > index) return;
    const res = scoreOrder(orderRef.current);
    resultsRef.current = [...resultsRef.current, res];
    setResults(resultsRef.current);
    setDrag(null);
    setPhase("reveal");
    if (res.perfect) burst({ x: 55, y: 50, tone: "great", sparks: 34, spread: 220 });
  }, [index, burst]);

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    const id = window.setTimeout(lock, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, lock]);

  const commit = (next: Item[]) => {
    orderRef.current = next;
    setOrder(next);
  };
  const move = (from: number, to: number) => {
    const next = [...orderRef.current];
    const [it] = next.splice(from, 1);
    next.splice(Math.max(0, Math.min(next.length, to)), 0, it!);
    if (from !== to) sfx.place();
    commit(next);
  };

  const target = drag ? Math.max(0, Math.min(order.length - 1, drag.from + Math.round(drag.dy / drag.row))) : -1;

  const onDown = (i: number) => (e: React.PointerEvent) => {
    if (phase !== "sort") return;
    e.preventDefault();
    const li = e.currentTarget as HTMLElement;
    li.setPointerCapture(e.pointerId);
    startY.current = e.clientY;
    setDrag({ from: i, dy: 0, row: li.offsetHeight });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ ...drag, dy: e.clientY - startY.current });
  };
  const onUp = () => {
    if (!drag) return;
    if (target !== drag.from) move(drag.from, target);
    setDrag(null);
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      orderRef.current = rounds[index + 1]!.items;
      setOrder(orderRef.current);
      setPhase("sort");
      setIndex(index + 1);
    } else if (!finished.current) {
      finished.current = true;
      const all = resultsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, rounds, onFinish]);

  const res = phase === "reveal" ? results[index] : undefined;
  const shown = phase === "reveal" ? truth : order;

  const most = truth[0]!.value;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "sort" ? (
            <>
              Order by <b className={s.what}>{METRIC_LABEL[r.metric].toLowerCase()}</b>
            </>
          ) : (
            <PointsLine points={res?.points ?? 0} parts={[`${res?.pairs}/10 pairs`, ...(res?.perfect ? ["100 perfect"] : [])]} multiplier={1} missText="+0" />
          )
        }
        score={sumPoints(results)}
        timer={phase === "sort" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} data-state={res ? (res.perfect ? "right" : "done") : "ask"}>
          <span className={s.glow} aria-hidden />
          <div className={s.head} key={`${index}${phase}`}>
            <Emblem metric={r.metric} className={s.icon} />
            <b>{phase === "sort" ? "Drag to reorder" : res?.perfect ? "Perfect order!" : "The true order"}</b>
          </div>
          {/* The places stay where they are: a big 1 at the top, a small 5 at the bottom. The countries move past them. */}
          <div className={s.places} aria-hidden>
            <svg viewBox="0 0 40 200" preserveAspectRatio="none">
              <path d="M2 4H38L23 196H17Z" fill="rgb(var(--hero-tint))" opacity="0.3" />
            </svg>
            {truth.map((_, i) => (
              <span key={i} style={{ ["--i" as string]: i }}>
                {i + 1}
              </span>
            ))}
          </div>
          <ol className={s.list} data-phase={phase} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} data-testid="rankit-list">
            {drag && phase === "sort" && <span className={s.gap} style={{ ["--pos" as string]: target }} aria-hidden />}
            {shown.map((it, i) => {
              // Where this item sits visually while dragging.
              let pos = i;
              if (drag && phase === "sort") {
                if (drag.from < target && i > drag.from && i <= target) pos = i - 1;
                else if (drag.from > target && i < drag.from && i >= target) pos = i + 1;
              }
              const dragging = drag?.from === i && phase === "sort";
              const yourPos = order.indexOf(it);
              const nth = r.items.indexOf(it);
              return (
                <li
                  key={it.name}
                  className={s.item}
                  data-dragging={dragging || undefined}
                  data-verdict={phase === "reveal" ? (yourPos === i ? "right" : "wrong") : undefined}
                  style={{ ...paint(HUE[nth]!), ["--pos" as string]: pos, ["--dy" as string]: `${dragging ? drag!.dy : 0}px`, ["--i" as string]: nth, ["--v" as string]: it.value / most }}
                  onPointerDown={onDown(i)}
                >
                  <div className={s.slab}>
                    <span className={s.bar} aria-hidden />
                    <span className={s.pole}>
                      <MiniFlag country={it.name} />
                    </span>
                    <span className={s.name} style={{ ["--len" as string]: Math.max(...it.name.split(" ").map((w) => w.length)) }}>
                      <b>{it.name}</b>
                    </span>
                    {phase === "reveal" ? (
                      <span className={s.value}>
                        <b>{formatValue(r.metric, it.value)}</b>
                        {yourPos !== i && <span className={s.was}>you: #{yourPos + 1}</span>}
                      </span>
                    ) : (
                      <span className={s.arrows}>
                        <button type="button" aria-label={`Move ${it.name} up`} disabled={i === 0} onPointerDown={(e) => e.stopPropagation()} onClick={() => move(i, i - 1)}>
                          <svg viewBox="0 0 20 20" aria-hidden>
                            <path d="M4 13L10 6L16 13" />
                          </svg>
                        </button>
                        <button type="button" aria-label={`Move ${it.name} down`} disabled={i === shown.length - 1} onPointerDown={(e) => e.stopPropagation()} onClick={() => move(i, i + 1)}>
                          <svg viewBox="0 0 20 20" aria-hidden>
                            <path d="M4 7L10 14L16 7" />
                          </svg>
                        </button>
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
          <Bursts bursts={bursts} />
        </div>
        <div className={s.side}>
          <div className={s.card} key={`m${index}`} style={paint(r.metric === "population" ? "pink" : "blue")}>
            <Emblem metric={r.metric} />
            <b>{METRIC_LABEL[r.metric]}</b>
            <span>at the top</span>
          </div>
          {phase === "sort" ? (
            <button type="button" className={k.next} onClick={lock}>
              Lock in
            </button>
          ) : (
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
              {index + 1 < ROUNDS ? "Next" : "See results"} →
            </button>
          )}
          <p className={`${k.hint} ${s.hint}`}>
            20 per pair in the right order, +100 if all five are. {r.metric === "population" ? "World Bank population figures." : "Land area from Natural Earth borders."}
          </p>
        </div>
      </div>
    </div>
  );
}
