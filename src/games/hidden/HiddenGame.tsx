"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createHidden, isHit, MAX_MISSES, offsets, ROUND_MS, ROUNDS, scoreRound, spanOf } from "./logic";
import s from "./Hidden.module.css";

type Phase = "play" | "solved" | "missed";

export function HiddenGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createHidden(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  /** First mark and the current end of the selection (letter indices in the joined line). */
  const [anchor, setAnchor] = useState<number | null>(null);
  const [end, setEnd] = useState<number | null>(null);
  const [misses, setMisses] = useState(0);
  const [wrong, setWrong] = useState<{ from: number; to: number; n: number } | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const dragging = useRef(false);
  const lineEl = useRef<HTMLDivElement>(null);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;
  const line = r.words.join("");
  const starts = offsets(r.words);

  const finishRound = useCallback(
    (solved: boolean, missCount: number) => {
      if (answersRef.current.length > index) return;
      const a = scoreRound(solved, performance.now() - shownAt.current, missCount, streakOf(answersRef.current, (x) => x.solved));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase(solved ? "solved" : "missed");
      setAnchor(null);
      setEnd(null);
      if (solved) {
        const el = lineEl.current?.querySelector<HTMLElement>(`[data-index="${r.start}"]`);
        const box = lineEl.current?.getBoundingClientRect();
        const b = el?.getBoundingClientRect();
        const x = box && b ? ((b.left - box.left + (b.width * r.target.length) / 2) / box.width) * 100 : 50;
        const y = box && b ? ((b.top - box.top + b.height / 2) / box.height) * 100 : 50;
        burst({ x: Math.min(90, Math.max(10, x)), y, tone: a.multiplier >= 1.3 || a.speed > 60 ? "great" : "good", sparks: 16, spread: 90 });
        window.setTimeout(() => sfx.solved(), 100);
      }
    },
    [r, burst, index],
  );

  const judge = useCallback(
    (a: number, b: number) => {
      const { from, to } = spanOf(line, a, b);
      if (isHit(r, from, to)) return finishRound(true, misses);
      const m = misses + 1;
      setMisses(m);
      setWrong({ from, to, n: performance.now() });
      setAnchor(null);
      setEnd(null);
      if (m >= MAX_MISSES) finishRound(false, m);
      else sfx.wrong();
    },
    [line, r, misses, finishRound],
  );

  const indexAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-index]");
    if (!el || !lineEl.current?.contains(el)) return null;
    return Number(el.dataset.index);
  };

  const onDown = (e: React.PointerEvent) => {
    if (phase !== "play" || (e.pointerType === "mouse" && e.button !== 0)) return;
    const i = indexAt(e.clientX, e.clientY);
    if (i === null) return;
    e.preventDefault();
    lineEl.current?.setPointerCapture?.(e.pointerId);
    dragging.current = true;
    if (anchor !== null && end === anchor) {
      // Second tap: the selection runs from the first mark to here.
      if (i === anchor) {
        setAnchor(null);
        setEnd(null);
        sfx.back();
        dragging.current = false;
        return;
      }
      setEnd(i);
      sfx.select(Math.abs(i - anchor));
      return;
    }
    setAnchor(i);
    setEnd(i);
    sfx.select(0);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current || anchor === null) return;
    const i = indexAt(e.clientX, e.clientY);
    if (i === null || i === end) return;
    setEnd(i);
    sfx.select(Math.min(8, Math.abs(i - anchor)));
  };
  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (anchor !== null && end !== null && end !== anchor) judge(anchor, end);
  };

  /** Keyboard / assistive tech: activating letters works like tapping them. */
  const activate = (i: number) => {
    if (phase !== "play") return;
    if (anchor === null) {
      setAnchor(i);
      setEnd(i);
      sfx.select(0);
    } else if (i === anchor) {
      setAnchor(null);
      setEnd(null);
    } else judge(anchor, i);
  };

  const timeoutRef = useRef(() => {});
  timeoutRef.current = () => {
    if (phase === "play") finishRound(false, misses);
  };
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeoutRef.current(), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (phase === "play") return;
    if (index + 1 < ROUNDS) {
      setPhase("play");
      setMisses(0);
      setWrong(null);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({
      score: sumPoints(all),
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((a) => a.solved && a.misses === 0),
    });
  }, [phase, index, onFinish]);

  useEffect(() => {
    if (phase === "play") return;
    const id = window.setTimeout(next, phase === "solved" ? 1900 : 3400);
    return () => window.clearTimeout(id);
  }, [phase, next]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase !== "play") {
        if (e.key === "Enter") next();
        return;
      }
      if (e.key === "Escape") {
        setAnchor(null);
        setEnd(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next]);

  const a = phase !== "play" ? answers[index] : undefined;
  let prompt: ReactNode = <span className={s.ask}>Read across the spaces</span>;
  if (a?.solved) prompt = <PointsLine points={a.points} parts={[`${Math.max(0, 100 - 30 * a.misses)} found`, ...(a.speed ? [`${a.speed} speed`] : [])]} multiplier={a.multiplier} />;
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        It was {r.target}
      </span>
    );

  const sel = anchor !== null && end !== null ? spanOf(line, anchor, end) : null;
  const showTarget = phase !== "play";
  const inTarget = (i: number) => i >= r.start && i < r.start + r.target.length;

  return (
    <div className={s.game} data-testid="hidden" data-phase={phase} data-round={index} data-start={r.start} data-len={r.target.length}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "play" ? { key: `h${index}`, ms: ROUND_MS, tone: "accent" } : null} />

      <div className={`${k.stage} ${s.stage}`} data-state={phase} key={`r${index}`}>
        <div className={s.badge} aria-hidden>
          <span className={s.badgeLabel}>Hidden</span>
          <span className={s.badgeTheme}>{r.theme.label}</span>
        </div>
        <div ref={lineEl} className={s.line} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} data-words={r.words.length}>
          {r.words.map((w, wi) => (
            <span key={wi} className={s.word} style={{ animationDelay: `${wi * 60}ms` }}>
              {[...w].map((ch, ci) => {
                const i = starts[wi]! + ci;
                const on = sel && i >= sel.from && i <= sel.to;
                const bad = wrong && i >= wrong.from && i <= wrong.to;
                const hit = showTarget && inTarget(i);
                return (
                  <button
                    key={`${ci}-${bad ? wrong.n : 0}`}
                    type="button"
                    className={s.letter}
                    data-index={i}
                    data-sel={on || undefined}
                    data-anchor={(i === anchor && phase === "play") || undefined}
                    data-wrong={(bad && !on && !hit) || undefined}
                    data-hit={hit || undefined}
                    data-hit-start={(hit && i === r.start) || undefined}
                    data-hit-end={(hit && i === r.start + r.target.length - 1) || undefined}
                    data-state={phase}
                    disabled={phase !== "play"}
                    onClick={(e) => e.detail === 0 && activate(i)}
                    aria-label={`${ch}, letter ${ci + 1} of ${w}`}
                  >
                    {ch}
                  </button>
                );
              })}
            </span>
          ))}
        </div>
        <Bursts bursts={bursts} />
      </div>

      <div className={s.status}>
        <span className={s.pick} data-testid="hidden-pick">
          {phase === "play" ? (sel && sel.to > sel.from ? sel.text : anchor !== null ? "Now the last letter" : "Mark the first letter, then the last") : "\u00a0"}
        </span>
        <span className={s.lives} aria-label={`${MAX_MISSES - misses} guesses left`}>
          {Array.from({ length: MAX_MISSES }, (_, i) => (
            <span key={i} className={s.life} data-used={i < misses || undefined} />
          ))}
        </span>
      </div>

      <div className={s.controls}>
        {phase === "play" ? (
          <button type="button" className={s.ghost} onClick={() => finishRound(false, misses)}>
            Reveal
          </button>
        ) : (
          <button type="button" className={k.next} ref={focusNoScroll} onClick={next}>
            {index + 1 < ROUNDS ? "Next" : "See results"}
          </button>
        )}
      </div>
      <p className={s.hint}>The word runs across the gaps between words. Tap its first and last letter, or drag across it.</p>
    </div>
  );
}
