"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { useShortPhone } from "../kit/useShortPhone";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import { type KeyState, WordsKeyboard } from "@/games/kit/words-Keyboard";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { bestNext, type Climb, createLadders, isClean, LADDER_MS, LADDERS, positionsFor, scoreClimb, solutionFrom, tryStep } from "./logic";
import s from "./Ladder.module.css";

type Phase = "play" | "won" | "lost";
type Toast = { n: number; text: string; kind: "bad" | "info" };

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
          setShake((k) => k + 1);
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
      if (!spots.length) setShake((k) => k + 1);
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

  const goBack = (k: number) => {
    if (phase !== "play" || k >= chain.length - 1) return;
    setChain(chain.slice(0, k + 1));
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
  // On a short phone only the last rung shows, so the keyboard never slides off the screen.
  const short = useShortPhone();
  const solution = phase === "lost" ? solutionFrom(l.from, l.to) : null;

  let prompt: ReactNode = (
    <span className={s.task}>
      <b>{l.from}</b> <span className={s.arrow}>→</span> <b>{l.to}</b>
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
  else if (c)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        {gaveUp ? "Gave up" : "Time's up"} · no points
      </span>
    );

  const keyStates: Partial<Record<string, KeyState>> = hint ? { [hint.ch]: "hint" } : {};
  const older = chain.slice(0, -1).map((w, k) => ({ w, k })).reverse();
  const shownRungs = phase === "play" ? older.slice(0, short ? 1 : 4) : older;
  const hidden = older.length - shownRungs.length;
  const reached = phase === "won";

  return (
    <div className={s.game} ref={root} data-testid="ladder" data-phase={phase} data-word={word} data-to={l.to} data-path={phase === "play" ? solutionFrom(word, l.to).join(",") : ""}>
      <GameHud round={index + 1} rounds={LADDERS} label="Ladder" prompt={prompt} score={sumPoints(climbs)} timer={phase === "play" ? { key: `l${index}`, ms: LADDER_MS } : null} />

      <div className={s.board} key={`b${index}`} data-state={phase} style={{ ["--n" as string]: l.to.length }}>
        <div className={s.goal} data-reached={reached || undefined}>
          <span className={s.tag}>{reached ? "Made it" : "Goal"}</span>
          <div className={s.word}>
            {[...l.to].map((ch, i) => (
              <span key={i} className={s.gtile} data-lit={word[i] === ch || undefined} style={{ animationDelay: `${i * 70}ms` }}>
                {ch}
              </span>
            ))}
          </div>
          {reached && <span className={s.burst} aria-hidden />}
        </div>

        {!reached && (
          <div className={s.current} key={`c${shake}`} data-shake={shake ? true : undefined}>
            <div className={s.word}>
              {[...word].map((ch, i) => (
                <button
                  key={`${word}-${i}`}
                  type="button"
                  className={s.tile}
                  data-sel={sel === i || undefined}
                  data-match={ch === l.to[i] || undefined}
                  data-hint={hint?.pos === i || undefined}
                  data-changed={chain.length > 1 && chain[chain.length - 2]![i] !== ch ? true : undefined}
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
            </div>
          </div>
        )}

        <ol className={s.rungs} data-testid="ladder-rungs">
          {shownRungs.map(({ w, k }, j) => (
            <li key={`${k}-${w}`} className={s.rung} data-start={k === 0 || undefined} data-win={reached || undefined} style={{ animationDelay: reached ? `${j * 70}ms` : undefined }}>
              <button type="button" className={s.rungBtn} onClick={() => goBack(k)} disabled={phase !== "play"} aria-label={k === 0 ? `Back to the start, ${w}` : `Back to ${w}`}>
                <span className={s.rw}>{w}</span>
                {k === 0 && <span className={s.startTag}>start</span>}
              </button>
            </li>
          ))}
          {hidden > 0 && <li className={s.more}>+{hidden} lower</li>}
        </ol>
      </div>

      <div className={s.status}>
        <span className={s.steps} data-over={steps > l.par || undefined}>
          Step <b className="num">{steps}</b> <span className={s.dim}>· par {l.par}</span>
        </span>
        {toast && phase === "play" && (
          <span key={toast.n} className={s.toast} data-kind={toast.kind}>
            {toast.text}
          </span>
        )}
        {solution && <span className={s.solution}>One way: {solution.join(" → ")}</span>}
      </div>

      {phase === "play" ? (
        <>
          <WordsKeyboard onLetter={typeLetter} onBack={undo} states={keyStates} />
          <div className={s.actions}>
            <button type="button" className={s.ghost} onClick={undo} disabled={chain.length < 2}>
              Undo
            </button>
            <button type="button" className={s.ghost} onClick={askHint}>
              Hint <span className={s.dim}>−30</span>
            </button>
            <button type="button" className={s.ghost} onClick={giveUp}>
              Give up
            </button>
          </div>
          <p className={s.hint}>Tap a letter, then a key. Or just type: if one spot works, it goes there.</p>
        </>
      ) : (
        <button type="button" className={s.primary} onClick={next} autoFocus>
          {index + 1 < LADDERS ? "Next ladder" : "See results"}
        </button>
      )}
    </div>
  );
}
