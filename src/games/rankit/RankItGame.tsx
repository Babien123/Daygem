"use client";

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createRounds, formatValue, type Item, METRIC_LABEL, type Ranking, ROUND_MS, ROUNDS, scoreOrder } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./RankIt.module.css";

type Phase = "sort" | "reveal";
const ROW = 64; // px, row pitch incl. gap

export function RankItGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("sort");
  const [order, setOrder] = useState<Item[]>(rounds[0]!.items);
  const [drag, setDrag] = useState<{ from: number; dy: number } | null>(null);
  const [results, setResults] = useState<Ranking[]>([]);
  const resultsRef = useRef<Ranking[]>([]);
  const orderRef = useRef<Item[]>(rounds[0]!.items);
  const startY = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[index]!;
  const truth = useMemo(() => [...r.items].sort((a, b) => b.value - a.value), [r]);

  const lock = useCallback(() => {
    setPhase((ph) => {
      if (ph !== "sort") return ph;
      const res = scoreOrder(orderRef.current);
      resultsRef.current = [...resultsRef.current, res];
      setResults(resultsRef.current);
      setDrag(null);
      return "reveal";
    });
  }, []);

  useLayoutEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    orderRef.current = rounds[index]!.items;
    setOrder(rounds[index]!.items);
    setPhase("sort");
    const id = window.setTimeout(lock, ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index, rounds, lock]);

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

  const target = drag ? Math.max(0, Math.min(order.length - 1, drag.from + Math.round(drag.dy / ROW))) : -1;

  const onDown = (i: number) => (e: React.PointerEvent) => {
    if (phase !== "sort") return;
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startY.current = e.clientY;
    setDrag({ from: i, dy: 0 });
  };
  const onMove = (e: React.PointerEvent) => {
    if (!drag) return;
    setDrag({ from: drag.from, dy: e.clientY - startY.current });
  };
  const onUp = () => {
    if (!drag) return;
    if (target !== drag.from) move(drag.from, target);
    setDrag(null);
  };

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) setIndex(index + 1);
    else if (!finished.current) {
      finished.current = true;
      const all = resultsRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }
  }, [index, onFinish]);

  const res = phase === "reveal" ? results[index] : undefined;
  const shown = phase === "reveal" ? truth : order;

  return (
    <div className={s.game}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={phase === "sort" ? <>Order by <b>{METRIC_LABEL[r.metric].toLowerCase()}</b></> : <PointsLine points={res?.points ?? 0} parts={[`${res?.pairs}/10 pairs`, ...(res?.perfect ? ["100 perfect"] : [])]} multiplier={1} missText="+0" />}
        score={sumPoints(results)}
        timer={phase === "sort" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />
      <div className={s.metric} key={`m${index}`}>
        <span className={s.top}>▲ {METRIC_LABEL[r.metric]}</span>
        <span className={s.dragHint}>{phase === "sort" ? "Drag to reorder" : res?.perfect ? "Perfect order!" : "The true order"}</span>
      </div>
      <ol className={s.list} data-phase={phase} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} style={{ height: ROW * shown.length }} data-testid="rankit-list">
        {shown.map((it, i) => {
          // Where this item sits visually while dragging.
          let pos = i;
          if (drag && phase === "sort") {
            if (i === drag.from) pos = i;
            else if (drag.from < target && i > drag.from && i <= target) pos = i - 1;
            else if (drag.from > target && i < drag.from && i >= target) pos = i + 1;
          }
          const dragging = drag?.from === i && phase === "sort";
          const yourPos = order.indexOf(it);
          const verdict = phase === "reveal" ? (yourPos === i ? "right" : "wrong") : undefined;
          return (
            <li
              key={it.name}
              className={s.item}
              data-dragging={dragging || undefined}
              data-verdict={verdict}
              style={{ transform: `translateY(${dragging ? i * ROW + drag!.dy : pos * ROW}px)` }}
              onPointerDown={onDown(i)}
            >
              <span className={`${s.rank} num`}>{i + 1}</span>
              <span className={s.name}>{it.name}</span>
              {phase === "reveal" ? (
                <span className={s.value}>
                  <span className="num">{formatValue(r.metric, it.value)}</span>
                  {yourPos !== i && <span className={s.was}>you: #{yourPos + 1}</span>}
                </span>
              ) : (
                <span className={s.arrows}>
                  <button type="button" aria-label={`Move ${it.name} up`} disabled={i === 0} onPointerDown={(e) => e.stopPropagation()} onClick={() => move(i, i - 1)}>
                    ▲
                  </button>
                  <button type="button" aria-label={`Move ${it.name} down`} disabled={i === shown.length - 1} onPointerDown={(e) => e.stopPropagation()} onClick={() => move(i, i + 1)}>
                    ▼
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <div className={s.footer}>
        <span className={s.hint}>{r.metric === "population" ? "World Bank population figures." : "Land area from Natural Earth borders."} 20 per pair in the right order, +100 if all five are.</span>
        {phase === "sort" ? (
          <button type="button" className={s.go} onClick={lock}>
            Lock in
          </button>
        ) : (
          <button type="button" className={s.go} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next" : "See results"} →
          </button>
        )}
      </div>
    </div>
  );
}
