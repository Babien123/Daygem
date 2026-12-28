"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { type KeyState, WordsKeyboard } from "@/games/kit/words-Keyboard";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { bestNext, type Climb, createLadders, isClean, LADDER_MS, LADDERS, positionsFor, scoreClimb, solutionFrom, tryStep } from "./logic";
import s from "./Ladder.module.css";

type Phase = "play" | "won" | "lost";
type Toast = { n: number; text: string; kind: "bad" | "info" };
/** One rung on the screen. `k` is its place in your climb, for going back to it. */
type Rung = { kind: "goal" | "gap" | "now" | "old" | "way" | "more"; word?: string; prev?: string; k?: number };

/** From cold blue at the foot to gold at the top, as on the cover. */
const SKY = ["blue", "indigo", "violet", "orchid", "pink", "orange", "gold"] as const;
/** More rungs than this get too thin to read: the lowest ones are counted instead. */
const MOST = 8;

export function LadderGame({ seed, onFinish }: GameViewProps) {
  const ladders = useMemo(() => createLadders(seed), [seed]);
  const [index, setIndex] = useState(0);
  const l = ladders[index]!;
  const [chain, setChain] = useState<string[]>([l.from]);
  const [sel, setSelState] = useState<number | null>(null);
  // The latest selection, readable before React re-renders (a key tapped right after a tile).
  const selRef = useRef<number | null>(null);
  const setSel = useCallback((v: number | null | ((p: number | null) => number | null)) => {
    const nv = typeof v === "function" ? v(selRef.current) : v;
    selRef.current = nv;
    setSelState(nv);
  }, []);
  const [hint, setHint] = useState<{ pos: number; ch: string } | null>(null);
  const [hints, setHints] = useState(0);
  const [phase, setPhase] = useState<Phase>("play");
  const [gaveUp, setGaveUp] = useState(false);
  const [climbs, setClimbs] = useState<Climb[]>([]);
  const [toast, setToast] = useState<Toast | null>(null);
  const [shake, setShake] = useState(0);
  const climbsRef = useRef<Climb[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const word = chain[chain.length - 1]!;
  const steps = chain.length - 1;

  const settle = useCallback(
    (solved: boolean, finalChain: string[]) => {
      const c = scoreClimb(l, solved, finalChain.length - 1, performance.now() - shownAt.current, hints, streakOf(climbsRef.current, isClean));
      climbsRef.current = [...climbsRef.current, c];
      setClimbs(climbsRef.current);
      setPhase(solved ? "won" : "lost");
      setSel(null);
      setHint(null);
      if (solved) window.setTimeout(() => sfx.levelUp(), 180);
    },
    [l, hints],
  );

  const step = useCallback(
    (pos: number, ch: string) => {
      if (phase !== "play") return;
      const r = tryStep(word, pos, ch);
      if (!r.ok) {
        if (r.reason === "word") {
          setToast({ n: performance.now(), text: `${word.slice(0, pos)}${ch}${word.slice(pos + 1)} isn't a word`, kind: "bad" });
          setShake((v) => v + 1);
          sfx.back();
        }
        return;
      }
      // Coming back to an earlier rung cuts the loop off, so steps stay honest.
      const back = chain.indexOf(r.word);
      const next = back >= 0 ? chain.slice(0, back + 1) : [...chain, r.word];
      setChain(next);
      setSel(null);
      setHint(null);
      setToast(null);
      if (r.word === l.to) settle(true, next);
      else sfx.hit(next.length - 1);
    },
    [phase, word, chain, l.to, settle],
  );

  const typeLetter = useCallback(
    (ch: string) => {
      if (phase !== "play") return;
      if (selRef.current !== null) return step(selRef.current, ch);
      const spots = positionsFor(word, ch);
      if (spots.length === 1) return step(spots[0]!, ch);
      setToast({ n: performance.now(), text: spots.length ? "Tap the letter to change first" : `No word with ${ch} in it from here`, kind: spots.length ? "info" : "bad" });
      if (!spots.length) setShake((v) => v + 1);
      sfx.back();
    },
    [phase, word, step],
  );

  const undo = useCallback(() => {
    if (phase !== "play" || chain.length < 2) return;
    setChain(chain.slice(0, -1));
    setSel(null);
    setHint(null);
    sfx.back();
  }, [phase, chain]);

  const goBack = (to: number) => {
    if (phase !== "play" || to >= chain.length - 1) return;
    setChain(chain.slice(0, to + 1));
    setSel(null);
    setHint(null);
    sfx.back();
  };

  const askHint = () => {
    if (phase !== "play") return;
    const n = bestNext(word, l.to);
    if (!n) return;
    const pos = [...n].findIndex((c, i) => c !== word[i]);
    setHint({ pos, ch: n[pos]! });
    setSel(pos);
    setHints((h) => h + 1);
    sfx.toggle(true);
  };

  const giveUp = useCallback(() => {
    if (phase !== "play") return;
    setGaveUp(true);
    settle(false, chain);
  }, [phase, settle, chain]);
  const timeUp = useCallback(() => {
    if (phase !== "play") return;
    setGaveUp(false);
    settle(false, chain);
  }, [phase, settle, chain]);

  // The round timer calls the latest give-up through a ref (a stale closure would see the old phase).
  const timeUpRef = useRef(timeUp);
  timeUpRef.current = timeUp;
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeUpRef.current(), LADDER_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < LADDERS) {
      const nl = ladders[index + 1]!;
      setChain([nl.from]);
      setSel(null);
      setHint(null);
      setHints(0);
      setToast(null);
      setPhase("play");
      setIndex(index + 1);
      scrollGameIntoView(root.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = climbsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, ladders, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase !== "play") {
        if (e.key === "Enter") next();
        return;
      }
      if (e.key === "Backspace") return void (e.preventDefault(), undo());
      if (e.key === "Escape") return void setSel(null);
      if (e.key === "ArrowLeft") return void setSel((p) => (p === null ? word.length - 1 : Math.max(0, p - 1)));
      if (e.key === "ArrowRight") return void setSel((p) => (p === null ? 0 : Math.min(word.length - 1, p + 1)));
      const d = Number(e.key);
      if (d >= 1 && d <= word.length) return void setSel((p) => (p === d - 1 ? null : d - 1));
      const ch = e.key.toUpperCase();
      if (/^[A-Z]$/.test(ch)) typeLetter(ch);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next, undo, typeLetter, word.length]);

  const c = phase !== "play" ? climbs[index] : undefined;
  const reached = phase === "won";

  let prompt: ReactNode = (
    <span className={s.task}>
      <span>
        Climb from <b>{l.from}</b> to <b>{l.to}</b>
      </span>
      <small data-over={steps > l.par || undefined}>
        Step <b className="num">{steps}</b> · par {l.par}
      </small>
    </span>
  );
  if (c?.solved)
    prompt = (
      <PointsLine
        points={c.points}
        parts={["100 goal", ...(c.parBonus ? [`${c.parBonus} par`] : []), `${c.speed} speed`, ...(c.hints ? [`−${c.hints * 30} hints`] : [])]}
        multiplier={c.multiplier}
      />
    );
  else if (c) prompt = <Miss>{`${gaveUp ? "Gave up" : "Time's up"} · here is one way up`}</Miss>;

  const keyStates: Partial<Record<string, KeyState>> = hint ? { [hint.ch]: "hint" } : {};

  // The ladder from the top down. It has as many rungs as par, so you see how far it is; a detour adds more.
  const top = Math.max(l.par, reached ? steps : steps + 1);
  const rungs: Rung[] = [{ kind: "goal", word: l.to, prev: reached ? chain[steps - 1] : undefined }];
  if (phase === "lost") {
    const way = solutionFrom(l.from, l.to);
    for (let i = way.length - 2; i >= 0; i--) rungs.push({ kind: i ? "way" : "old", word: way[i], prev: way[i - 1] });
  } else {
    for (let i = top - 1; i > steps; i--) rungs.push({ kind: "gap" });
    if (!reached) rungs.push({ kind: "now", word, prev: chain[steps - 1] });
    for (let i = steps - 1; i >= 0; i--) rungs.push({ kind: "old", word: chain[i], prev: chain[i - 1], k: i });
  }
  const hidden = Math.max(0, rungs.length - MOST);
  if (hidden) rungs.splice(MOST - 1, hidden + 1, { kind: "more" });

  const letters = (r: Rung) =>
    [...r.word!].map((ch, i) => (
      <span key={i} data-changed={(r.prev && r.prev[i] !== ch) || undefined}>
        {ch}
      </span>
    ));
  const place = (row: number, tone = true) => {
    const t = 1 - row / (rungs.length - 1);
    return { ...(tone ? paint(SKY[Math.round(t * (SKY.length - 1))]!) : null), ["--t" as string]: t, ["--row" as string]: row };
  };
  const nowRow = rungs.findIndex((r) => r.kind === "now");

  return (
    <div className={s.game} ref={root} data-testid="ladder" data-phase={phase} data-word={word} data-to={l.to} data-path={phase === "play" ? solutionFrom(word, l.to).join(",") : ""}>
      <GameHud round={index + 1} rounds={LADDERS} label="Ladder" prompt={prompt} score={sumPoints(climbs)} timer={phase === "play" ? { key: `l${index}`, ms: LADDER_MS } : null} />

      <div className={k.duo} data-even>
        <div className={`${k.stage} ${s.board}`} key={`b${index}`} data-state={phase} style={{ ["--n" as string]: l.to.length, ["--rows" as string]: rungs.length, ["--near" as string]: Math.min(1, steps / l.par) }}>
          <span className={s.sun} aria-hidden />
          <svg className={s.clouds} viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
            <path d="M18 96h58a11 11 0 0 0-3-21 17 17 0 0 0-32-5 13 13 0 0 0-22 8 9 9 0 0 0-1 18Z" />
            <path d="M226 142h54a10 10 0 0 0-2-20 16 16 0 0 0-30-4 12 12 0 0 0-20 7 9 9 0 0 0-2 17Z" />
            <path d="M-6 212h62a12 12 0 0 0-3-23 18 18 0 0 0-34-5 14 14 0 0 0-23 8 10 10 0 0 0-2 20Z" />
          </svg>
          <svg className={s.rails} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <defs>
              <linearGradient id="ladder-rail" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="100">
                <stop offset="0" stopColor="#ffe08a" />
                <stop offset="0.35" stopColor="#ff9d6b" />
                <stop offset="0.65" stopColor="#c07cff" />
                <stop offset="1" stopColor="#5c9fff" />
              </linearGradient>
            </defs>
            {["M17 2L6 103", "M83 2L94 103"].map((d) => (
              <g key={d}>
                <path d={d} className={s.railEdge} />
                <path d={d} className={s.rail} />
              </g>
            ))}
          </svg>

          <div className={s.goal} data-reached={reached || undefined} style={place(0)} aria-label={`Goal: ${l.to}`}>
            <svg className={s.flag} viewBox="0 0 26 32" aria-hidden>
              <path d="M4 31V3" stroke="#fff3cf" strokeWidth="3" strokeLinecap="round" />
              <path className={s.cloth} d="M5.5 3.5c6-3 10 3 17 0l-3 6 3 6c-7 3-11-3-17 0Z" fill="#ff5f76" />
            </svg>
            <span className={s.letters}>
              {[...l.to].map((ch, i) => (
                <span key={i} data-lit={reached || word[i] === ch || undefined}>
                  {ch}
                </span>
              ))}
            </span>
            {reached && <Spark tone="great" sparks={22} spread={150} />}
          </div>

          {rungs.map((r, row) => (r.kind === "gap" ? <span key={`gap${row}`} className={s.gap} style={place(row)} aria-hidden /> : null))}

          {nowRow > 0 && (
            <div className={s.now} key={`c${shake}-${steps}`} data-shake={shake ? true : undefined} style={{ ...place(nowRow), order: nowRow }}>
              {[...word].map((ch, i) => (
                <button
                  key={`${word}-${i}`}
                  type="button"
                  className={`${k.tile} ${s.tile}`}
                  style={ch === l.to[i] ? undefined : place(nowRow)}
                  data-tone={ch === l.to[i] ? "good" : undefined}
                  data-sel={sel === i || undefined}
                  data-on={sel === i || undefined}
                  data-hint={hint?.pos === i || undefined}
                  data-changed={steps > 0 && chain[steps - 1]![i] !== ch ? true : undefined}
                  data-pos={i}
                  disabled={phase !== "play"}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    if (phase !== "play") return;
                    setSel(selRef.current === i ? null : i);
                    sfx.select(i);
                  }}
                  aria-label={`Change letter ${i + 1}, ${ch}`}
                >
                  {ch}
                </button>
              ))}
              {toast && (
                <span key={toast.n} className={s.toast} data-kind={toast.kind}>
                  {toast.text}
                </span>
              )}
            </div>
          )}

          <ol className={s.rungs} data-testid="ladder-rungs">
            {rungs.map((r, row) =>
              r.kind === "more" ? (
                <li key="more" className={s.more}>
                  +{hidden + 1} lower
                </li>
              ) : r.kind === "old" || r.kind === "way" ? (
                <li key={`${phase}-${r.word}`} className={s.rung} data-kind={r.kind} style={place(row, r.kind === "old")}>
                  <button type="button" className={s.plank} onClick={() => r.k !== undefined && goBack(r.k)} disabled={phase !== "play"} aria-label={r.prev ? `Back to ${r.word}` : `Back to the start, ${r.word}`}>
                    <span className={s.letters}>{letters(r)}</span>
                  </button>
                </li>
              ) : null,
            )}
          </ol>
        </div>

        <div className={s.side} data-done={phase !== "play" || undefined}>
          {/* The keyboard keeps its place when the climb is over, so the ladder doesn't jump. */}
          <div className={s.controls} inert={phase !== "play"}>
            <WordsKeyboard onLetter={typeLetter} onBack={undo} states={keyStates} />
            <div className={s.actions}>
              <button type="button" className={k.quiet} onClick={undo} disabled={chain.length < 2}>
                Undo
              </button>
              <button type="button" className={k.quiet} onClick={askHint}>
                Hint <small className={s.cost}>−30</small>
              </button>
              <button type="button" className={k.quiet} onClick={giveUp}>
                Give up
              </button>
            </div>
            <p className={`${k.hint} ${s.hint}`}>Tap a letter, then a key. Or just type: if one spot works, it goes there.</p>
          </div>
          {phase !== "play" && (
            <div className={s.after}>
              {reached && (
                <p className={s.verdict}>
                  <b className="num">{steps}</b> steps{steps <= l.par ? ", right on par" : `, par was ${l.par}`}
                </p>
              )}
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < LADDERS ? "Next ladder" : "See results"} <span aria-hidden>→</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
