"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { WordsKeyboard } from "@/games/kit/words-Keyboard";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, matchMember, type Round, ROUNDS, scoreRound } from "./logic";
import { Emblem } from "./Emblem";
import { Ball, Planet, PLANETS } from "./Planet";
import s from "./RollCall.module.css";

type Phase = "ask" | "reveal";
type Note = { key: number; text: string; tone: "bad" | "same" | "good"; who?: number } | null;
const clean = (a: Answer) => a.found === a.of && a.hints === 0 && a.wrong === 0;

/** How many stand in each row, by the size of the set: on a tall board, and on a low one (a small phone). */
const ROWS: Record<number, readonly [number, number]> = { 3: [3, 3], 4: [2, 4], 5: [3, 5], 6: [3, 3], 7: [4, 4], 8: [4, 4], 9: [5, 5], 12: [4, 4] };

/** Sets that are colours themselves are shown as balls in those colours: [colour, its shade]. */
const COLOURS: Record<string, readonly [string, string]> = {
  Red: ["#ff4d62", "#c81f48"], Orange: ["#ff9a2e", "#d9600a"], Yellow: ["#ffd338", "#e39a10"], Green: ["#35c96e", "#0d8a4e"], Blue: ["#4a90ff", "#1f55d8"], Indigo: ["#5a50f0", "#3426b4"],
  Violet: ["#b06cff", "#7a2ee0"], Black: ["#4a3a78", "#2c1f56"], Pink: ["#ff86bd", "#dc3a88"], Brown: ["#b0682c", "#7a3f14"],
};
const SOLAR = ["Mercury", "Venus", "Earth", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune"];
/** The planets look like themselves. In other sets everybody gets one of the twelve, starting at a new one every round. */
const planetOf = (r: Round, i: number) => (/^The planets/.test(r.label) ? SOLAR.indexOf(r.members[i]!.name) : (r.index * 5 + i * 7) % PLANETS);

/** A long word may break where it falls apart by itself, a name with a hyphen stays in one piece. */
const SOFT = /(?<=^|\s)(Electro|Dodeca|Icosa|Octa|Tetra|Meta|Sedi|Equi|Michel|Halicar|Mauso|Tropo|Strato|Meso|Thermo|Exo|Sagit|Capri|Champion|Candle|Percus|Bal|Gryffin|Huffle|Slyth|Raven)(?=[a-z]{3,})/g;
const soft = (name: string) => name.replace(SOFT, "$1\u00ad").replace(/-/g, "-\u2060");
/** The longest piece that can't be broken decides how big the names are. */
const longest = (names: readonly string[]) => Math.max(...names.flatMap((n) => soft(n).split(/[\s\u00ad]/)).map((w) => w.length));
/** How many lines the longest name takes when a line holds the longest piece: every planet in a row leaves room for as many. */
function linesOf(names: readonly string[]) {
  const line = Math.max(11, longest(names));
  const lines = names.map((name) => {
    let count = 1;
    let used = 0;
    for (const w of soft(name).split(/[\s\u00ad]/)) {
      if (used && used + 1 + w.length > line) {
        count++;
        used = w.length;
      } else used += (used ? 1 : 0) + w.length;
    }
    return count;
  });
  return Math.min(3, Math.max(...lines));
}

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
  const [bursts, burst] = useBursts();
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const noteKey = useRef(0);
  const board = useRef<HTMLElement>(null);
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

  const say = (text: string, tone: "bad" | "same" | "good", who?: number) => {
    noteKey.current += 1;
    setNote({ key: noteKey.current, text, tone, ...(who === undefined ? {} : { who }) });
  };

  /** Sparks where the absentee turns up. */
  const cheer = useCallback(
    (member: number, last: boolean) => {
      const box = board.current?.getBoundingClientRect();
      const at = board.current?.querySelectorAll("li")[member]?.querySelector("[data-orb]")?.getBoundingClientRect();
      if (!box || !at) return;
      burst({ x: ((at.x + at.width / 2 - box.x) / box.width) * 100, y: ((at.y + at.height / 2 - box.y) / box.height) * 100, tone: last ? "great" : "good", sparks: last ? 18 : 12, spread: last ? 96 : 70 });
    },
    [burst],
  );

  const submit = useCallback(() => {
    if (phase !== "ask" || !typed.trim()) return;
    const m = matchMember(r.members, typed);
    const slot = r.missing.indexOf(m);
    if (slot >= 0 && found[slot] === null) {
      const f = found.map((x, i) => (i === slot ? Math.max(0, performance.now() - shownAt.current) : x));
      const last = f.every((x) => x !== null);
      setFound(f);
      setTyped("");
      cheer(m, last);
      if (last) finish(f, hinted, wrong);
      else {
        sfx.correct(1);
        say(`${r.members[m]!.name}: present!`, "good");
      }
      return;
    }
    if (m >= 0) {
      sfx.back();
      say(`${r.members[m]!.name} is already here`, "same", m);
      setTyped("");
      return;
    }
    sfx.wrong();
    setWrong(wrong + 1);
    say(`Not ${typed.trim()}`, "bad");
    setTyped("");
  }, [phase, typed, r, found, hinted, wrong, finish, cheer]);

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
  else if (a) prompt = <Miss>Time&apos;s up</Miss>;

  const unfound = r.missing.filter((_, i) => found[i] === null).map((m) => r.members[m]!.name);
  const n = r.members.length;
  const [tall, low] = ROWS[n] ?? [4, 4];
  const names = r.members.map((m) => m.name);

  return (
    <div className={s.game} data-testid="rollcall" data-phase={phase} data-round={index} data-missing={unfound.join("|")} data-present={r.members.filter((_, i) => !r.missing.includes(i)).map((m) => m.name).join("|")}>
      <GameHud round={index + 1} rounds={ROUNDS} prompt={prompt} score={sumPoints(answers)} timer={phase === "ask" ? { key: `r${index}`, ms: r.ms } : null} />
      <div className={k.duo}>
        <section className={`${k.stage} ${s.board}`} data-state={a ? (a.found === a.of ? "right" : "wrong") : "ask"} ref={board}>
          <Space />
          <div className={s.register} key={`g${index}`}>
            <h2 className={s.label} style={paint("orchid")}>
              <Emblem label={r.label} className={s.emblem} />
              <span>{r.label}</span>
            </h2>
            <ol className={s.list} data-ordered={r.ordered || undefined} style={{ "--ct": tall, "--rt": Math.ceil(n / tall), "--cl": low, "--rl": Math.ceil(n / low), "--len": longest(names), "--lines": linesOf(names) } as CSSProperties}>
              {r.members.map((m, i) => {
                const slot = r.missing.indexOf(i);
                const got = slot >= 0 && found[slot] !== null && found[slot] !== undefined;
                const late = slot >= 0 && phase === "reveal" && !got;
                const open = slot >= 0 && !got && !late;
                const called = note?.who === i;
                return (
                  <li key={m.name} className={s.member} data-gap={slot < 0 ? undefined : got ? "found" : late ? "late" : "open"} style={{ "--i": i } as CSSProperties}>
                    <span className={s.orb} data-orb data-called={called ? note.key % 2 : undefined}>
                      {open ? (
                        <Gap letter={hinted[slot] ? m.name[0]! : null} />
                      ) : (
                        <span className={s.body}>
                          <Face round={r} member={i} />
                        </span>
                      )}
                      {open ? null : (
                        <svg className={s.badge} viewBox="0 0 24 24" aria-hidden>
                          <circle cx="12" cy="12" r="12" fill="#fff" />
                          <circle cx="12" cy="12" r="9.6" fill={late ? "#f0305a" : "#12a866"} />
                          <path d={late ? "M8.4 8.4l7.2 7.2M15.6 8.4l-7.2 7.2" : "M7.4 12.4l3.2 3.2 6-6.8"} fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                    <span className={s.name}>{!open ? soft(m.name) : hinted[slot] ? `${m.name[0]}…` : "absent"}</span>
                  </li>
                );
              })}
            </ol>
          </div>
          <Bursts bursts={bursts} />
        </section>

        <div className={s.side} data-done={phase === "reveal" || undefined}>
          {/* The keys keep their place while you read the answer, so the board doesn't jump. */}
          <div className={s.controls} inert={phase !== "ask"}>
            <div className={s.entry}>
              <div className={s.field} data-testid="rollcall-typed" aria-live="polite" data-typed={typed ? true : undefined}>
                <Horn />
                {typed ? (
                  <span className={s.typed} style={{ "--n": typed.length } as CSSProperties}>
                    {[...typed].map((ch, i) => (
                      <span key={i}>{ch}</span>
                    ))}
                  </span>
                ) : (
                  <span className={s.note} data-tone={note?.tone} key={note?.key ?? 0}>
                    {note?.text ?? (
                      <>
                        Type a name <small>Spelling slips are fine</small>
                      </>
                    )}
                  </span>
                )}
                {typed ? <span className={s.caret} aria-hidden /> : null}
              </div>
              <button type="button" className={`${k.quiet} ${s.hint}`} onPointerDown={(e) => e.preventDefault()} onClick={hint} disabled={found.every((x, i) => x !== null || hinted[i])}>
                Hint <small>½</small>
              </button>
            </div>
            <WordsKeyboard onLetter={(ch) => setTyped((x) => (x.length < 32 ? x + ch.toLowerCase() : x))} onBack={() => setTyped((x) => x.slice(0, -1))} onEnter={submit} enterLabel="Call" ready={typed.trim().length > 0} />
            <div className={s.foot}>
              <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
              <p className={k.hint}>A hint shows the first letter for half points.</p>
            </div>
          </div>
          {a ? (
            <div className={s.after}>
              <div className={s.who} aria-hidden>
                {r.missing.map((m, i) => (
                  <span key={m} data-late={found[i] === null || undefined}>
                    <Face round={r} member={m} />
                    {r.members[m]!.name}
                  </span>
                ))}
              </div>
              <p className={s.verdict} data-tone={a.found === a.of ? "good" : "late"}>
                {a.found === a.of ? "All present!" : a.found ? "One never answered" : two ? "They never answered" : "Never answered"}
              </p>
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll}>
                {index + 1 < ROUNDS ? "Next roll call" : "See results"} <span aria-hidden>→</span>
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** What a member looks like: a planet, or a ball in its own colour. */
function Face({ round, member }: { round: Round; member: number }) {
  if (/colour/.test(round.label)) return <Ball colour={COLOURS[round.members[member]!.name] ?? COLOURS.Violet!} className={s.planet} />;
  return <Planet kind={planetOf(round, member)} className={s.planet} />;
}

/** The empty place: a ring of gold that waits for its planet, with rays round it as on the cover. After a hint it holds the first letter. */
function Gap({ letter }: { letter: string | null }) {
  return (
    <span className={s.gap} data-hinted={letter ? true : undefined}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <g className={s.rays} stroke="#ffe27a" strokeWidth="4" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d={i % 2 ? "M50-5v-5" : "M50-5v-10"} transform={`rotate(${i * 30 + 15} 50 50)`} />
          ))}
        </g>
        <circle cx="50" cy="50" r="42" fill="#ff9a2e" opacity="0.5" />
        <circle className={s.dashes} cx="50" cy="50" r="42" fill="none" stroke="#ffe27a" strokeWidth="6.5" strokeDasharray="13 9" strokeLinecap="round" />
      </svg>
      <b key={letter ?? "?"}>{letter ?? "?"}</b>
    </span>
  );
}

/** Orbits round a sun in the corner, and stars. */
function Space() {
  return (
    <span className={s.space} aria-hidden>
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMinYMin slice">
        <g fill="none" stroke="#e2ceff" strokeWidth="1.6" opacity="0.32">
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={i} cx="-30" cy="-40" r={110 + i * 52} />
          ))}
        </g>
        <g fill="#fff">
          {STARS.map(([x, y, size, o]) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r={size} opacity={o} />
          ))}
        </g>
      </svg>
    </span>
  );
}
/** Scattered by hand-picked steps, the same every time. */
const STARS = Array.from({ length: 34 }, (_, i) => [(i * 149 + 23) % 400, (i * 97 + 11) % 300, 0.8 + ((i * 7) % 5) * 0.32, 0.35 + ((i * 3) % 6) * 0.1] as const);

/** What you call the names through. */
function Horn() {
  return (
    <svg className={s.horn} viewBox="0 0 40 40" aria-hidden>
      <path d="M8 16h9L31 7v26L17 24H8a3 3 0 0 1-3-3v-2a3 3 0 0 1 3-3Z" fill="#ffc23a" />
      <path d="M17 24H8a3 3 0 0 1-3-3v-1h26v13Z" fill="#f28a1c" />
      <path d="M11 24h6l3 10h-6Z" fill="#ffc23a" />
      <path d="M35 15a7 7 0 0 1 0 10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
