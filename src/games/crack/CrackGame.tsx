"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { WordsKeyboard } from "@/games/kit/words-Keyboard";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Crack, createWords, isGuess, letterStates, mark, scoreCrack, TRIES, WORD_MS, WORDS } from "./logic";
import s from "./Crack.module.css";

type Phase = "play" | "won" | "lost";
const FLIP_MS = 130;
const REVEAL_MS = FLIP_MS * 4 + 420;

export function CrackGame({ seed, onFinish }: GameViewProps) {
  const targets = useMemo(() => createWords(seed), [seed]);
  const [index, setIndex] = useState(0);
  const t = targets[index]!;
  const [guesses, setGuesses] = useState<string[]>([]);
  const [settled, setSettled] = useState(0);
  const [typed, setTyped] = useState("");
  const [phase, setPhase] = useState<Phase>("play");
  const [busy, setBusy] = useState(false);
  const [cracks, setCracks] = useState<Crack[]>([]);
  const [toast, setToast] = useState<{ n: number; text: string } | null>(null);
  const [shake, setShake] = useState(0);
  const cracksRef = useRef<Crack[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  const finishWord = useCallback(
    (solved: boolean, tries: number) => {
      const c = scoreCrack(t.answer, solved, tries, performance.now() - shownAt.current, streakOf(cracksRef.current, (x) => x.solved));
      cracksRef.current = [...cracksRef.current, c];
      setCracks(cracksRef.current);
      setPhase(solved ? "won" : "lost");
      if (solved) sfx.solved();
    },
    [t.answer],
  );

  const submit = useCallback(() => {
    if (phase !== "play" || busy) return;
    if (typed.length < 5) {
      setToast({ n: performance.now(), text: "Five letters" });
      setShake((n) => n + 1);
      return sfx.back();
    }
    if (!isGuess(typed)) {
      setToast({ n: performance.now(), text: "Not in our word list" });
      setShake((n) => n + 1);
      return sfx.back();
    }
    const next = [...guesses, typed];
    setGuesses(next);
    setTyped("");
    setToast(null);
    setBusy(true);
    const m = mark(typed, t.answer);
    m.forEach((how, i) => window.setTimeout(() => (how === "right" ? sfx.hit(i) : how === "near" ? sfx.select(i) : sfx.tap()), FLIP_MS * i + 160));
    window.setTimeout(() => {
      setBusy(false);
      setSettled(next.length);
      if (typed === t.answer) finishWord(true, next.length);
      else if (next.length >= TRIES) finishWord(false, next.length);
    }, REVEAL_MS);
  }, [phase, busy, typed, guesses, t.answer, finishWord]);

  const type = useCallback(
    (ch: string) => {
      if (phase !== "play" || busy) return;
      setTyped((w) => (w.length < 5 ? w + ch : w));
    },
    [phase, busy],
  );
  const erase = useCallback(() => {
    if (phase !== "play" || busy) return;
    setTyped((w) => w.slice(0, -1));
  }, [phase, busy]);

  const timeUp = useCallback(() => {
    if (phase !== "play") return;
    setBusy(false);
    finishWord(false, guesses.length);
  }, [phase, guesses.length, finishWord]);
  const timeUpRef = useRef(timeUp);
  timeUpRef.current = timeUp;
  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeUpRef.current(), WORD_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < WORDS) {
      setGuesses([]);
      setSettled(0);
      setTyped("");
      setToast(null);
      setPhase("play");
      setIndex(index + 1);
      scrollGameIntoView(root.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = cracksRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (phase !== "play") {
        if (e.key === "Enter") next();
        return;
      }
      if (e.key === "Enter") return void (e.preventDefault(), submit());
      if (e.key === "Backspace") return void (e.preventDefault(), erase());
      const ch = e.key.toUpperCase();
      if (/^[A-Z]$/.test(ch)) type(ch);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, next, submit, erase, type]);

  const keyStates = useMemo(() => letterStates(guesses.slice(0, settled), t.answer), [guesses, settled, t.answer]);
  const c = phase !== "play" ? cracks[index] : undefined;

  let prompt: ReactNode = (
    <span>
      Try <b className={`num ${s.try}`}>{Math.min(TRIES, guesses.length + 1)}</b> of {TRIES}
    </span>
  );
  if (c?.solved) prompt = <PointsLine points={c.points} parts={["100 cracked", `${c.tryBonus} tries`, `${c.speed} speed`]} multiplier={c.multiplier} silent />;
  else if (c) prompt = <Miss>It was {t.answer}</Miss>;

  const rows = Array.from({ length: TRIES }, (_, r) => r);
  return (
    <div className={s.game} ref={root} data-testid="crack" data-phase={phase} data-answer={t.answer}>
      <GameHud round={index + 1} rounds={WORDS} label="Word" prompt={prompt} score={sumPoints(cracks)} timer={phase === "play" ? { key: `w${index}`, ms: WORD_MS } : null} />

      <div className={k.duo} data-even>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.vault}`} key={`v${index}`} data-state={phase}>
            {rows.map((r) => {
              const g = guesses[r];
              const live = r === guesses.length && phase === "play";
              const letters = g ?? (live ? typed : "");
              const marks = g ? mark(g, t.answer) : null;
              const won = phase === "won" && g === t.answer;
              return (
                <div key={live ? `live${shake}` : r} className={s.row} data-live={live || undefined} data-won={won || undefined} data-shake={live && shake > 0 ? true : undefined} data-testid={`crack-row-${r}`}>
                  {Array.from({ length: 5 }, (_, i) => {
                    const ch = letters[i] ?? "";
                    return (
                      <div key={i} className={s.cell} data-mark={marks?.[i]} data-filled={ch ? true : undefined} style={{ ["--i" as string]: i }}>
                        <span className={s.gem}>
                          <span className={s.ch}>{ch}</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
            {toast && (
              <span key={toast.n} className={s.toast}>
                {toast.text}
              </span>
            )}
          </div>
        </div>

        {phase === "play" ? (
          <div>
            <WordsKeyboard onLetter={type} onBack={erase} onEnter={submit} states={keyStates} disabled={busy} enterLabel="Enter" />
          </div>
        ) : (
          <div className={s.after}>
            {phase === "lost" && (
              <div className={s.answer} aria-hidden>
                {[...t.answer].map((ch, i) => (
                  <span key={i} className={k.tile} data-tone="hero" style={{ animationDelay: `${i * 90}ms` }}>
                    {ch}
                  </span>
                ))}
              </div>
            )}
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
              {index + 1 < WORDS ? "Next word" : "See results"} →
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
