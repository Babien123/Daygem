"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { SprintClock } from "@/games/kit/numbersKit";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { accepts, createRounds, type Round, scoreSolve, SKIP_PENALTY_MS, type Solve, TIME_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Jumble.module.css";

type Flash = { n: number; kind: "right" | "wrong" | "skip"; text: string };

const TILT = [-9, 5, -4, 8, -6, 9, -3, 6];
const NUDGE = [0.06, -0.08, 0.05, -0.04, -0.07, 0.08, -0.05, 0.04];
/** How the loose letters lie, for words of 5 to 8 letters: letters per row, and how many times bigger they are than a place in the rack. */
const LOW = { rows: [[3, 2], [3, 3], [4, 3], [4, 4]], bigger: [1.6, 1.86, 1.68, 1.9] };
const TALL = { rows: [[2, 1, 2], [2, 2, 2], [2, 3, 2], [3, 2, 3]], bigger: [2.1, 2.4, 2.3, 2.6] };

/** Where loose letter `i` lies, from the middle and counted in letters. */
function lies(rows: number[], i: number): [number, number] {
  let row = 0;
  let col = i;
  while (col >= rows[row]!) col -= rows[row++]!;
  return [col - (rows[row]! - 1) / 2, row - (rows.length - 1) / 2];
}

/** A low board has room for two rows, a tall one for three with bigger letters: the stylesheet picks one. */
function thrown(n: number, i: number): CSSProperties {
  const v = (i * 3 + n) % 8;
  const [x2, y2] = lies(LOW.rows[n - 5]!, i);
  const [x3, y3] = lies(TALL.rows[n - 5]!, i);
  return { ["--x2" as string]: x2, ["--y2" as string]: y2 + NUDGE[v]!, ["--x3" as string]: x3 + NUDGE[(v + 3) % 8]!, ["--y3" as string]: y3 + NUDGE[v]!, ["--r" as string]: `${TILT[v]}deg` };
}

/** Places for finished words beside the board on a wide screen. */
const TRAY = 6;

/** The letters in the order that spells the word. */
function solution(r: Round): number[] {
  const order: number[] = [];
  for (const ch of r.word) order.push(r.letters.findIndex((c, i) => c === ch && !order.includes(i)));
  return order;
}

export function JumbleGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [i, setI] = useState(0);
  const [slots, setSlots] = useState<number[]>([]);
  const [solves, setSolves] = useState<Solve[]>([]);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [locked, setLocked] = useState(false);
  const [gone, setGone] = useState<{ n: number; word: string } | null>(null);
  const solvesRef = useRef<Solve[]>([]);
  const deadline = useRef(0);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const r = rounds[Math.min(i, rounds.length - 1)]!;

  useEffect(() => {
    gameStart.current = performance.now();
    shownAt.current = performance.now();
    deadline.current = performance.now() + TIME_MS;
    let raf = 0;
    const tick = () => {
      const t = deadline.current - performance.now();
      // Twenty steps a second look the same on a bar this slow, and spare the phone two thirds of the work.
      setLeft(Math.max(0, Math.ceil(t / 50) * 50));
      if (t <= 0) return setOver(true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    if (!over) return;
    sfx.timeUp();
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = solvesRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.length ? all.map(({ quality, points }): RoundOutcome => ({ quality, points })) : [{ points: 0, quality: 0 }],
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 2000);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const advance = useCallback((solved?: string) => {
    if (solved) setGone({ n: performance.now(), word: solved });
    setSlots([]);
    setLocked(false);
    shownAt.current = performance.now();
    if (i + 1 >= rounds.length) setOver(true);
    else setI(i + 1);
  }, [i, rounds.length]);

  const place = useCallback(
    (tile: number) => {
      if (over || locked || slots.includes(tile)) return;
      const next = [...slots, tile];
      setSlots(next);
      sfx.select(next.length);
      if (next.length < r.letters.length) return;
      const guess = next.map((k) => r.letters[k]).join("");
      if (accepts(r, guess)) {
        const sv = scoreSolve(r.word, performance.now() - shownAt.current);
        solvesRef.current = [...solvesRef.current, sv];
        setSolves(solvesRef.current);
        setFlash({ n: performance.now(), kind: "right", text: `+${sv.points}` });
        sfx.correct(Math.min(5, solvesRef.current.length - 1));
        setLocked(true);
        window.setTimeout(() => advance(guess), 650);
      } else {
        setFlash({ n: performance.now(), kind: "wrong", text: "Not quite" });
        sfx.wrong();
        setLocked(true);
        window.setTimeout(() => {
          setSlots([]);
          setLocked(false);
        }, 450);
      }
    },
    [over, locked, slots, r, advance],
  );

  const unplace = (pos: number) => {
    if (over || locked) return;
    setSlots(slots.slice(0, pos));
    sfx.back();
  };

  const skip = useCallback(() => {
    if (over || locked) return;
    deadline.current -= SKIP_PENALTY_MS;
    setFlash({ n: performance.now(), kind: "skip", text: `It was ${r.word} · −5 s` });
    sfx.back();
    setLocked(true);
    setSlots(solution(r));
    window.setTimeout(advance, 900);
  }, [over, locked, r, advance]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return;
      if (e.key === "Backspace") return void setSlots((sl) => (locked ? sl : sl.slice(0, -1)));
      if (e.key === "Escape") return void setSlots([]);
      const ch = e.key.toUpperCase();
      if (!/^[A-Z]$/.test(ch)) return;
      const tile = r.letters.findIndex((c, k) => c === ch && !slots.includes(k));
      if (tile >= 0) place(tile);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [r, slots, place, locked]);

  const state = flash && locked ? flash.kind : over ? "over" : undefined;
  const n = r.letters.length;
  // When the time is up, the letters lie down as the word you were looking for.
  const placed = over && left === 0 && state === "over" ? solution(r) : slots;
  const tone = { right: "good", wrong: "bad", skip: "near", over: "near" } as const;

  return (
    <div className={s.game}>
      <GameHud
        round={solves.length}
        label="Solved"
        prompt={
          over ? (
            "Time!"
          ) : (
            <span key={i} className={s.clue}>
              <small>Clue</small> {r.clue}
            </span>
          )
        }
        score={sumPoints(solves)}
      />
      <SprintClock left={left} total={TIME_MS} flash={flash?.kind === "skip" ? { key: flash.n, text: "−5 s", good: false } : null} />

      <div className={`${k.duo} ${s.play}`}>
        <div className={`${k.stage} ${s.board}`} data-state={state}>
          <div className={s.table} data-long={n > 6 || undefined} style={{ ["--n" as string]: n, ["--k2" as string]: LOW.bigger[n - 5], ["--k3" as string]: TALL.bigger[n - 5] }}>
            <svg className={s.swoosh} viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden>
              {[0, 1, 2, 3, 4].map((v) => (
                <path key={v} d={`M${-40 + v * 12},${100 + v * 46} q190,${-150 + v * 8} 380,-40`} />
              ))}
            </svg>

            <div className={s.rack}>
              <div className={s.slots} data-testid="jumble-slots">
                {r.letters.map((_, pos) => {
                  const tile = slots[pos];
                  return (
                    <button
                      key={pos}
                      type="button"
                      className={s.slot}
                      data-next={(!locked && !over && pos === slots.length) || undefined}
                      onClick={() => unplace(pos)}
                      disabled={tile === undefined || locked || over}
                      aria-label={tile === undefined ? `Empty ${pos + 1}` : `Remove ${r.letters[tile]}`}
                    />
                  );
                })}
              </div>
              {state === "right" && <Spark tone="great" sparks={18} spread={150} />}
            </div>

            <div className={s.tiles} data-testid="jumble-tiles" data-word={r.word}>
              {r.letters.map((ch, tile) => {
                const pos = placed.indexOf(tile);
                const inRack = pos >= 0;
                return (
                  <button
                    key={`${i}-${tile}`}
                    type="button"
                    className={s.piece}
                    data-in={inRack || undefined}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      place(tile);
                    }}
                    disabled={inRack || over}
                    style={{ ...(inRack ? { ["--p" as string]: pos - (n - 1) / 2 } : thrown(n, tile)), ["--i" as string]: inRack ? pos : tile }}
                    aria-label={`Letter ${ch}`}
                  >
                    <span className={`${k.tile} ${s.face}`} data-tone={inRack && state ? tone[state] : "hero"}>
                      {ch}
                    </span>
                  </button>
                );
              })}
            </div>
            <span className={s.lip} aria-hidden />

            {/* The word you just solved leaves the rack while the next letters land. */}
            {gone && (
              <span key={gone.n} className={s.gone} aria-hidden>
                {[...gone.word].map((ch, pos) => (
                  <span key={pos} style={{ ["--x" as string]: pos - (gone.word.length - 1) / 2, ["--i" as string]: pos, ["--m" as string]: gone.word.length }}>
                    <span className={k.tile} data-tone="good">
                      {ch}
                    </span>
                  </span>
                ))}
              </span>
            )}
            {flash && (
              <span key={flash.n} className={s.toast} data-kind={flash.kind}>
                {flash.text}
              </span>
            )}
          </div>
        </div>

        <div className={s.side}>
          <ul className={s.solved} aria-label="Solved words">
            {solves
              .slice(-TRAY)
              .reverse()
              .map((v) => (
                <li key={v.word}>
                  <span>{v.word}</span>
                  <b className="num">+{v.points}</b>
                </li>
              ))}
            {Array.from({ length: Math.max(0, TRAY - solves.length) }, (_, v) => (
              <li key={v} aria-hidden />
            ))}
          </ul>
          <button type="button" className={k.quiet} onClick={skip} disabled={over || locked}>
            Skip <small className={s.cost}>−5 s</small>
          </button>
          <p className={`${k.hint} ${s.hint}`}>
            Tap the letters<span className={k.keys}>, or type them</span>. Tap a letter in the rack to take it back.
          </p>
        </div>
      </div>
    </div>
  );
}
