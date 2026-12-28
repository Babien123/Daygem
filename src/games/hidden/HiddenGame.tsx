"use client";

import { type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { Lives } from "@/games/kit/ReactionFx";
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
  const stageEl = useRef<HTMLDivElement>(null);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;
  const line = r.words.join("");
  const starts = offsets(r.words);

  /** Middle of a run of letters, in % of the board. */
  const middleOf = (from: number, to: number) => {
    const box = stageEl.current?.getBoundingClientRect();
    const [p, q] = [from, to].map((i) => lineEl.current?.querySelector(`[data-index="${i}"]`)?.getBoundingClientRect());
    if (!box || !p || !q) return { x: 50, y: 50 };
    return { x: (((p.left + q.right) / 2 - box.left) / box.width) * 100, y: (((p.top + q.bottom) / 2 - box.top) / box.height) * 100 };
  };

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
        const m = middleOf(r.start, r.start + r.target.length - 1);
        burst({ x: Math.min(88, Math.max(12, m.x)), y: m.y, tone: a.multiplier >= 1.3 || a.speed > 60 ? "great" : "good", sparks: 18, spread: 110 });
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
  let prompt: ReactNode = "Read across the spaces";
  if (a?.solved) prompt = <PointsLine points={a.points} parts={[`${Math.max(0, 100 - 30 * a.misses)} found`, ...(a.speed ? [`${a.speed} speed`] : [])]} multiplier={a.multiplier} />;
  else if (a) prompt = <Miss>It was {r.target}</Miss>;

  const sel = anchor !== null && end !== null ? spanOf(line, anchor, end) : null;
  const showTarget = phase !== "play";
  const inTarget = (i: number) => i >= r.start && i < r.start + r.target.length;

  // The searchlight hangs from the top of the board. It wanders until you mark something, then it points there.
  const aim = showTarget ? [r.start, r.start + r.target.length - 1] : sel ? [sel.from, sel.to] : null;
  const aimKey = aim?.join();
  const [tilt, setTilt] = useState<number | null>(null);
  useLayoutEffect(() => {
    const box = stageEl.current?.getBoundingClientRect();
    if (!aim || !box) return setTilt(null);
    const m = middleOf(aim[0]!, aim[1]!);
    setTilt((-Math.atan2(((m.x - 50) / 100) * box.width, (m.y / 100) * box.height + 12) * 180) / Math.PI);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aimKey, index]);

  return (
    <div className={s.game} data-testid="hidden" data-phase={phase} data-round={index} data-start={r.start} data-len={r.target.length}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "play" ? { key: `h${index}`, ms: ROUND_MS, tone: "accent" } : null} />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.stage}`} data-state={phase} ref={stageEl}>
          <div className={s.light} data-idle={tilt === null || undefined} style={tilt === null ? undefined : { transform: `rotate(${tilt.toFixed(1)}deg)` }} aria-hidden>
            <span className={s.beam} />
            <svg className={s.lamp} viewBox="0 0 60 44">
              <path d="M18 0h24l3 16H15z" fill="#a9b6f2" />
              <path d="M12 14h36l8 24a5 5 0 0 1-5 6H9a5 5 0 0 1-5-6z" fill="#ffb52e" />
              <path d="M12 14h36l2.600 8H9.400z" fill="#ffd977" />
              <ellipse cx="30" cy="42" rx="24" ry="4.500" fill="#fff6d4" />
            </svg>
          </div>
          <div className={s.badge} key={`b${index}`}>
            Hidden <b>{r.theme.label}</b>
          </div>
          <div ref={lineEl} key={`l${index}`} className={s.line} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} data-words={r.words.length}>
            {r.words.map((w, wi) => (
              <span key={wi} className={s.word} style={{ animationDelay: `${wi * 70}ms` }}>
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
                      data-state={phase}
                      disabled={phase !== "play"}
                      style={hit ? { ["--n" as string]: i - r.start } : undefined}
                      onClick={(e) => e.detail === 0 && activate(i)}
                      aria-label={`${ch}, letter ${ci + 1} of ${w}`}
                    >
                      <span>{ch}</span>
                    </button>
                  );
                })}
              </span>
            ))}
          </div>
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side}>
          <div className={s.status}>
            <span className={s.pick} data-testid="hidden-pick" data-word={(phase === "play" && sel && sel.to > sel.from) || a?.solved || undefined}>
              {phase !== "play" ? r.target : sel && sel.to > sel.from ? sel.text : anchor !== null ? "Now the last letter" : "Tap the first letter"}
            </span>
            <span role="img" aria-label={`${MAX_MISSES - misses} guesses left`}>
              <Lives left={MAX_MISSES - misses} total={MAX_MISSES} />
            </span>
          </div>
          {phase === "play" ? (
            <button type="button" className={`${k.quiet} ${s.reveal}`} onClick={() => finishRound(false, misses)}>
              Reveal
            </button>
          ) : (
            <button type="button" className={k.next} ref={focusNoScroll} onClick={next}>
              {index + 1 < ROUNDS ? "Next" : "See results"} <span aria-hidden>→</span>
            </button>
          )}
          <p className={`${k.hint} ${s.hint}`}>The word runs across the gaps between words. Tap its first and last letter, or drag across it.</p>
        </div>
      </div>
    </div>
  );
}
