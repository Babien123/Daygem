"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { ComboMeter } from "@/games/kit/Juice";
import { KnowledgeBurst } from "@/games/kit/knowledge-burst";
import { WordsKeyboard } from "@/games/kit/words-Keyboard";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, matchMember, ROUNDS, scoreRound } from "./logic";
import s from "./RollCall.module.css";

type Phase = "ask" | "reveal";
type Note = { key: number; text: string; tone: "bad" | "same" | "good" } | null;
const clean = (a: Answer) => a.found === a.of && a.hints === 0 && a.wrong === 0;

export function RollCallGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("ask");
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<(number | null)[]>([]);
  const [hinted, setHinted] = useState<boolean[]>([]);
  const [wrong, setWrong] = useState(0);
  const [note, setNote] = useState<Note>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const noteKey = useRef(0);
  const r = rounds[index]!;

  // Round state resets during render when the round changes (no flash of the old round).
  const [shownRound, setShownRound] = useState(-1);
  if (shownRound !== index) {
    setShownRound(index);
    setFound(r.missing.map(() => null));
    setHinted(r.missing.map(() => false));
    setWrong(0);
    setTyped("");
    setNote(null);
  }

  const finish = useCallback(
    (f: (number | null)[], h: boolean[], w: number) => {
      const a = scoreRound(f, h, w, streakOf(answersRef.current, clean), r.ms);
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
    },
    [r],
  );

  const say = (text: string, tone: "bad" | "same" | "good") => {
    noteKey.current += 1;
    setNote({ key: noteKey.current, text, tone });
  };

  const submit = useCallback(() => {
    if (phase !== "ask" || !typed.trim()) return;
    const m = matchMember(r.members, typed);
    const slot = r.missing.indexOf(m);
    if (slot >= 0 && found[slot] === null) {
      const f = found.map((x, i) => (i === slot ? Math.max(0, performance.now() - shownAt.current) : x));
      setFound(f);
      setTyped("");
      if (f.every((x) => x !== null)) finish(f, hinted, wrong);
      else {
        sfx.correct(1);
        say(`${r.members[m]!.name}: present!`, "good");
      }
      return;
    }
    if (m >= 0) {
      sfx.back();
      say(`${r.members[m]!.name} is already here`, "same");
      setTyped("");
      return;
    }
    sfx.wrong();
    setWrong(wrong + 1);
    say(`Not ${typed.trim()}`, "bad");
    setTyped("");
  }, [phase, typed, r, found, hinted, wrong, finish]);

  const hint = useCallback(() => {
    if (phase !== "ask") return;
    const slot = found.findIndex((x, i) => x === null && !hinted[i]);
    if (slot < 0) return;
    sfx.flip();
    setHinted(hinted.map((h, i) => h || i === slot));
  }, [phase, found, hinted]);

  const timeUp = useCallback(() => {
    if (phase !== "ask") return;
    finish(found, hinted, wrong);
  }, [phase, found, hinted, wrong, finish]);
  const timeUpRef = useRef(timeUp);
  timeUpRef.current = timeUp;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => timeUpRef.current(), r.ms);
    return () => window.clearTimeout(id);
  }, [index, r.ms]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setPhase("ask");
      setIndex(index + 1);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ perfect: all.every(clean), score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  // Physical keyboard.
  const submitRef = useRef(submit);
  submitRef.current = submit;
  const nextRef = useRef(next);
  nextRef.current = next;
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && t.tagName === "BUTTON" && e.key === "Enter" && phase === "reveal") return;
      if (phase === "reveal") {
        if (e.key === "Enter" && !e.repeat) nextRef.current();
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        submitRef.current();
      } else if (e.key === "Backspace") {
        e.preventDefault();
        setTyped((x) => x.slice(0, -1));
      } else if (e.key === "?") hint();
      else if (e.key.length === 1 && /[\p{L}\p{N} '\-.]/u.test(e.key)) {
        e.preventDefault();
        setTyped((x) => (x.length < 32 ? x + e.key : x));
      }
    };
    window.addEventListener("keydown", onDown);
    return () => window.removeEventListener("keydown", onDown);
  }, [phase, hint]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const streak = streakOf(answers, clean);
  const two = r.missing.length > 1;

  let prompt: ReactNode = two ? "Two are absent. Who?" : "One is absent. Who?";
  if (a && a.found > 0)
    prompt = (
      <PointsLine
        points={a.points}
        parts={[`${a.found} of ${a.of} named`, `${a.speed} speed`, ...(a.hints ? ["hint ½"] : []), ...(a.wrong ? [`−${a.wrong * 10} guesses`] : [])]}
        multiplier={a.multiplier}
        missText="Named, but the wrong guesses cost it all"
      />
    );
  else if (a)
    prompt = (
      <span className={s.bad}>
        <MissSound />
        Time&apos;s up
      </span>
    );

  const unfound = r.missing.filter((_, i) => found[i] === null).map((m) => r.members[m]!.name);

  return (
    <div className={s.game} data-testid="rollcall" data-phase={phase} data-round={index} data-missing={unfound.join("|")} data-present={r.members.filter((_, i) => !r.missing.includes(i)).map((m) => m.name).join("|")}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "ask" ? { key: `r${index}`, ms: r.ms } : null} />
      <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
      <section className={s.register} key={`g${index}`}>
        <h2 className={s.label}>{r.label}</h2>
        <ol className={s.list} data-count={r.members.length} data-ordered={r.ordered || undefined}>
          {r.members.map((m, i) => {
            const slot = r.missing.indexOf(i);
            if (slot < 0)
              return (
                <li key={m.name} className={s.member} style={{ animationDelay: `${i * 35}ms` }}>
                  <span className={s.tick} aria-hidden>
                    ✓
                  </span>
                  <span className={s.mname}>{m.name}</span>
                </li>
              );
            const got = found[slot] !== null && found[slot] !== undefined;
            const late = phase === "reveal" && !got;
            return (
              <li key={m.name} className={s.member} data-gap={got ? "found" : late ? "late" : "open"} style={{ animationDelay: `${i * 35}ms` }}>
                <span className={s.tick} aria-hidden>
                  {got ? "✓" : late ? "✕" : "?"}
                </span>
                <span className={s.mname}>{got || late ? m.name : hinted[slot] ? `${m.name[0]}…` : "absent"}</span>
                {got && <KnowledgeBurst sparks={8} />}
              </li>
            );
          })}
        </ol>
      </section>
      {phase === "ask" ? (
        <>
          <div className={s.entry}>
            <div className={s.field} data-testid="rollcall-typed" aria-live="polite">
              {typed ? <span>{typed}</span> : <span className={s.placeholder}>Type a name</span>}
              <span className={s.caret} aria-hidden />
            </div>
            <button type="button" className={s.hint} onPointerDown={(e) => e.preventDefault()} onClick={hint} disabled={found.every((x, i) => x !== null || hinted[i])}>
              Hint
            </button>
          </div>
          <p className={s.note} data-tone={note?.tone} key={note?.key ?? 0}>
            {note?.text ?? "Spelling slips are fine. A hint shows the first letter for half points."}
          </p>
          <WordsKeyboard onLetter={(ch) => setTyped((x) => (x.length < 32 ? x + ch.toLowerCase() : x))} onBack={() => setTyped((x) => x.slice(0, -1))} onEnter={submit} enterLabel="Call" />
        </>
      ) : (
        <div className={s.after}>
          <button type="button" className={s.next} onClick={next} ref={focusNoScroll}>
            {index + 1 < ROUNDS ? "Next roll call" : "See results"}
          </button>
        </div>
      )}
    </div>
  );
}
