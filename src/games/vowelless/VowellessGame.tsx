"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, LATE_PICK_MS, PICK_MS, ROUNDS, scoreAnswer, SOLVE_MS } from "./logic";
import s from "./Vowelless.module.css";

type Phase = "solve" | "pick" | "reveal";
const VOWEL = /[AEIOU]/;
/** How much wider than a letter the gap between two groups is. */
const GAP = 0.6;
const wide = (lines: readonly string[][]) => {
  const all = lines.flat();
  return all.join("").length + (all.length - 1) * GAP;
};

/** The groups on two lines, split where the longer line gets shortest. A single line stays when they are few. */
function twoLines(groups: string[]): string[][] {
  if (wide([groups]) <= 5) return [groups];
  const splits = groups.slice(1).map((_, i) => [groups.slice(0, i + 1), groups.slice(i + 1)]);
  const longest = (lines: string[][]) => Math.max(...lines.map((l) => wide([l])));
  return splits.sort((a, b) => longest(a) - longest(b))[0] ?? [groups];
}

/**
 * Lines of letters, and how many letters wide they are: `--w1` when everything stands on one line (a wide board),
 * `--w2` for the widest of the lines under each other (a tall one).
 */
function measure(lines: readonly string[][]): CSSProperties {
  return { ["--w1" as string]: Math.max(4, wide(lines)), ["--w2" as string]: Math.max(4, ...lines.map((l) => wide([l]))), ["--lines" as string]: lines.length };
}

export function VowellessGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("solve");
  const [solveMs, setSolveMs] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const board = useRef<HTMLDivElement>(null);
  const stood = useRef<DOMRect[]>([]);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;

  const buzz = useCallback(() => {
    if (phase !== "solve") return;
    setSolveMs(performance.now() - shownAt.current);
    setPhase("pick");
    sfx.pop();
  }, [phase]);

  const pick = useCallback(
    (o: string | null) => {
      if (phase !== "pick") return;
      const a = scoreAnswer(r, o, solveMs, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      stood.current = [...(board.current?.querySelectorAll("[data-ch]") ?? [])].map((el) => el.getBoundingClientRect());
      if (a.right) window.setTimeout(() => burst({ x: 50, y: 46, tone: "great", sparks: 22, spread: 170 }), 420);
      setPhase("reveal");
    },
    [phase, r, solveMs, burst],
  );

  // The consonants slide from where they stood to their places in the word; the vowels drop in between them.
  useLayoutEffect(() => {
    if (phase !== "reveal" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const now = board.current?.querySelectorAll<HTMLElement>("[data-ch='consonant']") ?? [];
    now.forEach((el, i) => {
      const from = stood.current[i];
      if (!from) return;
      const to = el.getBoundingClientRect();
      const move = `translate(${from.left + from.width / 2 - to.left - to.width / 2}px, ${from.top + from.height / 2 - to.top - to.height / 2}px) scale(${from.width / to.width})`;
      el.animate([{ transform: move }, { transform: "none" }], { duration: 420, easing: "cubic-bezier(0.3, 1.2, 0.5, 1)", fill: "backwards" });
    });
  }, [phase]);

  // Timers call the latest handlers through refs (a stale closure would see the old phase).
  const lateRef = useRef(() => {});
  lateRef.current = () => {
    if (phase !== "solve") return;
    setSolveMs(null);
    setPhase("pick");
    sfx.whoosh();
  };
  const pickRef = useRef(pick);
  pickRef.current = pick;
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => lateRef.current(), SOLVE_MS);
    return () => window.clearTimeout(id);
  }, [index]);
  const pickMs = solveMs === null ? LATE_PICK_MS : PICK_MS;
  useEffect(() => {
    if (phase !== "pick") return;
    const id = window.setTimeout(() => pickRef.current(null), pickMs);
    return () => window.clearTimeout(id);
  }, [phase, index, pickMs]);

  // The last three seconds tick, as the clock of every other game does. Here the clock is the fuse on the board.
  const fuse = phase === "solve" ? SOLVE_MS : phase === "pick" ? pickMs : 0;
  useEffect(() => {
    if (fuse < 4000) return;
    const ids = [3, 2, 1].map((left) => window.setTimeout(() => sfx.tick(left === 1), fuse - left * 1000));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [fuse, index, phase]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setPhase("solve");
      setSolveMs(null);
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1500 : 2600);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase === "solve" && (e.key === " " || e.key === "Enter")) return void (e.preventDefault(), buzz());
      const n = Number(e.key);
      if (phase === "pick" && n >= 1 && n <= 4) pick(r.options[n - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, buzz, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  let prompt: ReactNode = (
    <span key={index} className={s.theme}>
      <small>Theme</small> {r.theme}
    </span>
  );
  if (a?.right) prompt = <PointsLine points={a.points} parts={[solveMs === null ? "60 late" : "100 right", ...(a.speed ? [`${a.speed} speed`] : [])]} multiplier={a.multiplier} />;
  else if (a) prompt = <Miss>{a.picked ? "Not that one" : "Too slow"}</Miss>;

  const lines = phase === "reveal" ? r.answer.split(" ").map((w) => [w]) : twoLines(r.groups);
  let n = 0;
  let vowels = 0;

  return (
    <div className={s.game} data-testid="vowelless" data-phase={phase} data-answer={r.answer}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} data-state={a ? (a.right ? "right" : "wrong") : phase} ref={board}>
          {/* The vowels leave as the letters land. */}
          {phase !== "reveal" && (
            <div className={s.ghosts} key={`g${index}`} aria-hidden>
              {[..."AEIOU"].map((ch, i) => (
                <span key={ch} className={k.tile} style={{ ...paint("ice"), ["--i" as string]: i }}>
                  {ch}
                </span>
              ))}
            </div>
          )}
          <div className={s.letters} key={phase === "reveal" ? `a${index}` : `r${index}`} style={measure(lines)} {...(phase === "reveal" ? {} : { role: "img", "aria-label": `Letters: ${r.groups.join(" ")}` })}>
            {lines.map((groups, li) => (
              <span key={li} className={s.line}>
                {groups.map((g, gi) => (
                  <span key={gi} className={s.group}>
                    {[...g].map((ch, i) => {
                      const vowel = phase === "reveal" && VOWEL.test(ch);
                      return (
                        <span
                          key={i}
                          className={`${k.tile} ${s.ch}`}
                          data-ch={vowel ? "vowel" : "consonant"}
                          data-tone={vowel ? undefined : "hero"}
                          style={{ ...(vowel ? paint("ice") : null), ["--i" as string]: vowel ? vowels++ : n++ }}
                        >
                          {ch}
                        </span>
                      );
                    })}
                  </span>
                ))}
              </span>
            ))}
          </div>
          <Bursts bursts={bursts} />
          <div className={s.fuse} key={`${phase}${index}`} data-on={fuse > 0 || undefined} data-short={phase === "pick" || undefined} style={{ ["--ms" as string]: `${fuse}ms` }} aria-hidden>
            <span className={s.rope}>
              <span />
            </span>
            <span className={s.runner}>
              <svg viewBox="-24 -24 48 48">
                <circle r="9" fill="#ffd45a" />
                <circle r="5" fill="#fff" />
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <path key={i} d={`M0 ${i % 2 ? -11 : -13}V${i % 2 ? -17 : -23}`} transform={`rotate(${i * 45 + 12})`} stroke="#ffe9a0" strokeWidth="3" strokeLinecap="round" />
                ))}
              </svg>
            </span>
          </div>
        </div>

        <div className={s.side}>
          {phase === "solve" ? (
            <button
              type="button"
              className={`${k.next} ${s.buzz}`}
              onPointerDown={(e) => {
                e.preventDefault();
                buzz();
              }}
              onClick={(e) => e.detail === 0 && buzz()}
            >
              Got it!
              <span className={s.sub}>then pick it, fast</span>
            </button>
          ) : (
            <div className={s.options}>
              {r.options.map((o, i) => {
                const state = phase === "pick" ? "idle" : o === r.answer ? "answer" : o === a?.picked ? "picked" : "dim";
                return (
                  <button
                    key={o}
                    type="button"
                    className={`${k.option} ${s.opt}`}
                    data-state={state}
                    data-option={o}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      pick(o);
                    }}
                    onClick={(e) => e.detail === 0 && pick(o)}
                    disabled={phase !== "pick"}
                    style={{ ["--i" as string]: i }}
                  >
                    <span className={k.keycap}>{i + 1}</span>
                    {o}
                  </button>
                );
              })}
            </div>
          )}
          <p className={`${k.hint} ${s.hint}`}>
            {phase === "solve" ? (
              <>
                The vowels are gone and the gaps have moved.<span className={k.keys}> Space or Enter for Got it.</span>
              </>
            ) : phase === "pick" && solveMs === null ? (
              "Out of think time: pick for 60 points."
            ) : (
              "\u00a0"
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
