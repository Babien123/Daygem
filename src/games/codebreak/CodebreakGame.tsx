"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { White } from "@/games/kit/White";
import { PointsLine } from "@/games/kit/PointsLine";
import { SolveBurst, SpeedMeter, useClock, usePuzzleRun } from "@/games/kit/logic-kit";
import k from "@/games/kit/Stage.module.css";
import { formatTime, type PuzzleScore, scoreParts } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { allCodes, candidates, type Config, createPuzzle, type Feedback, feedback, scoreCode } from "./logic";
import s from "./Codebreak.module.css";

const PEG_HUES: HueId[] = ["ruby", "orange", "gold", "green", "blue", "violet"];
const PEG_NAMES = ["Red", "Orange", "Yellow", "Green", "Blue", "Purple"];

/** A small shape in every peg so colours never have to be told apart by hue alone. */
function PegMark({ c }: { c: number }) {
  const d = [
    <circle key="0" cx="12" cy="12" r="4" />,
    <path key="1" d="M12 7l5 9H7z" />,
    <rect key="2" x="8" y="8" width="8" height="8" rx="1" />,
    <path key="3" d="M12 6l6 6-6 6-6-6z" />,
    <path key="4" d="M12 6l1.8 4 4.2.4-3.2 2.8 1 4.2L12 15.2 8.2 17.4l1-4.2L6 10.4l4.2-.4z" />,
    <path key="5" d="M10 6h4v4h4v4h-4v4h-4v-4H6v-4h4z" />,
  ][c];
  return (
    <svg viewBox="0 0 24 24" className={s.mark} aria-hidden>
      {d}
    </svg>
  );
}

type Score = PuzzleScore & { guesses: number };

export function CodebreakGame({ seed, difficulty = "normal", onFinish }: GameViewProps) {
  const puzzle = useMemo(() => createPuzzle(seed, difficulty), [seed, difficulty]);
  const pool = useMemo(() => allCodes(puzzle.config), [puzzle.config]);
  const run = usePuzzleRun<Score>(puzzle.secrets.length, onFinish);
  return (
    <Code
      key={`${seed}:${difficulty}:${run.index}`}
      config={puzzle.config}
      secret={puzzle.secrets[run.index]!}
      pool={pool}
      round={run.index + 1}
      rounds={puzzle.secrets.length}
      total={run.total}
      wins={run.wins}
      result={run.results[run.index]}
      last={run.last}
      onDone={run.record}
      onNext={run.next}
    />
  );
}

interface Row {
  guess: number[];
  fb: Feedback;
  left: number;
  wasted: boolean;
}

function Code({ config, secret, pool, round, rounds, total, wins, result, last, onDone, onNext }: { config: Config; secret: number[]; pool: number[][]; round: number; rounds: number; total: number; wins: boolean[]; result?: Score; last: boolean; onDone: (r: Score) => void; onNext: () => void }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [cur, setCur] = useState<(number | null)[]>(() => Array(config.slots).fill(null));
  const [cursor, setCursor] = useState(0);
  const [shake, setShake] = useState(0);
  const done = !!result;
  const clock = useClock(done);
  const listRef = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const full = cur.every((c) => c !== null);
  const place = (c: number) => {
    if (done) return;
    if (!config.repeats && cur.includes(c)) {
      setShake((x) => x + 1);
      sfx.back();
      return;
    }
    const at = cur[cursor] === null ? cursor : cur.findIndex((x) => x === null);
    if (at < 0) return;
    const next = [...cur];
    next[at] = c;
    setCur(next);
    sfx.select(c);
    const after = next.findIndex((x, i) => x === null && i > at);
    setCursor(after >= 0 ? after : Math.max(0, next.findIndex((x) => x === null)));
  };
  const clearSlot = (i: number) => {
    if (done) return;
    if (cur[i] !== null) {
      const next = [...cur];
      next[i] = null;
      setCur(next);
      sfx.back();
    }
    setCursor(i);
  };
  const backspace = () => {
    const filled = cur.map((c, i) => (c !== null ? i : -1)).filter((i) => i >= 0);
    const i = filled[filled.length - 1];
    if (i !== undefined) clearSlot(i);
  };

  const check = () => {
    if (done || !full) return;
    const guess = cur as number[];
    const fb = feedback(secret, guess);
    const history = [...rows.map(({ guess: g, fb: f }) => ({ guess: g, fb: f }))];
    const before = candidates(config, history, pool);
    const wasted = !before.some((code) => code.every((v, i) => v === guess[i]));
    const left = candidates(config, [{ guess, fb }], before).length;
    const nextRows = [...rows, { guess, fb, left, wasted }];
    setRows(nextRows);
    setCur(Array(config.slots).fill(null));
    setCursor(0);
    // The feedback pegs land one by one, each with its own note.
    const pegs = [...Array(fb.exact).fill("exact"), ...Array(fb.near).fill("near")];
    pegs.forEach((kind, j) => timers.current.push(window.setTimeout(() => (kind === "exact" ? sfx.hit(j + 1) : sfx.select(j)), 140 + j * 120)));
    if (!pegs.length) timers.current.push(window.setTimeout(() => sfx.tap(), 140));
    const cracked = fb.exact === config.slots;
    if (cracked || nextRows.length >= config.maxGuesses) {
      if (cracked) timers.current.push(window.setTimeout(() => sfx.solved(), 140 + pegs.length * 120));
      onDone(scoreCode(config, cracked, nextRows.length, clock.elapsed()));
    }
    requestAnimationFrame(() => listRef.current?.querySelector("[data-current]")?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  };

  const checkRef = useRef(check);
  checkRef.current = check;
  const placeRef = useRef(place);
  placeRef.current = place;
  const backRef = useRef(backspace);
  backRef.current = backspace;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (done) {
        if (e.key === "Enter") onNext();
        return;
      }
      const n = Number(e.key);
      if (n >= 1 && n <= config.colors) placeRef.current(n - 1);
      else if (e.key === "Backspace") backRef.current();
      else if (e.key === "Enter") checkRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onNext, config.colors]);

  const cracked = result?.solved;
  const leftNow = rows.length ? rows[rows.length - 1]!.left : pool.length;
  const tone = !result ? undefined : !cracked ? "miss" : result.guesses <= 3 ? "perfect" : "good";

  return (
    <div className={s.game}>
      <GameHud
        round={round}
        rounds={rounds}
        label="Code"
        prompt={
          result ? (
            <PointsLine points={result.points} parts={scoreParts(result, "guesses left")} multiplier={1} silent={!!cracked} missText="Out of guesses · +0" />
          ) : (
            "Crack the four-colour code"
          )
        }
        score={total}
        wins={wins}
      />
      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} style={{ ["--rows" as string]: config.maxGuesses }}>
          <div className={s.secret} data-open={done || undefined} data-cracked={cracked || undefined} data-testid="codebreak" data-secret={secret.join(",")} data-repeats={config.repeats || undefined}>
            <span className={s.num} aria-hidden />
            <div className={s.pegs}>
              {secret.map((c, i) => (
                <span key={i} className={s.secretPeg} style={{ ...paint(PEG_HUES[c]!), ["--i" as string]: i }}>
                  <span className={s.lid}>?</span>
                  <span className={`${s.peg} ${s.under}`} data-filled>
                    <PegMark c={c} />
                  </span>
                </span>
              ))}
            </div>
            <span className={s.possible} data-one={leftNow === 1 || undefined}>
              <b data-testid="codebreak-left">{leftNow}</b> possible
            </span>
          </div>
          <div className={s.rows} ref={listRef}>
            {Array.from({ length: config.maxGuesses }, (_, r) => {
              const row = rows[r];
              const current = !done && r === rows.length;
              const pegs = row ? [...Array(row.fb.exact).fill(2), ...Array(row.fb.near).fill(1), ...Array(config.slots - row.fb.exact - row.fb.near).fill(0)] : [];
              return (
                <div key={r} className={s.row} data-current={current || undefined} data-past={!!row || undefined} data-win={(row && row.fb.exact === config.slots) || undefined}>
                  <span className={s.num}>{r + 1}</span>
                  <div className={s.pegs} key={current ? `s${shake}` : undefined} data-shake={(current && shake > 0) || undefined}>
                    {Array.from({ length: config.slots }, (_, i) => {
                      const c = row ? row.guess[i]! : current ? cur[i] : null;
                      const filled = c !== null && c !== undefined;
                      const look = filled ? paint(PEG_HUES[c]!) : undefined;
                      return current ? (
                        <button
                          key={i}
                          type="button"
                          className={s.peg}
                          data-filled={filled || undefined}
                          data-cursor={cursor === i || undefined}
                          style={look}
                          onClick={() => clearSlot(i)}
                          aria-label={`Slot ${i + 1}${filled ? `, ${PEG_NAMES[c]}` : ", empty"}`}
                        >
                          {filled && (
                            <>
                              <White className={s.shine} />
                              <PegMark c={c} />
                            </>
                          )}
                        </button>
                      ) : (
                        <span key={i} className={s.peg} data-filled={filled || undefined} style={look}>
                          {filled && (
                            <>
                              <White className={s.shine} />
                              <PegMark c={c} />
                            </>
                          )}
                        </span>
                      );
                    })}
                  </div>
                  <div className={s.fb} aria-label={row ? `${row.fb.exact} exact, ${row.fb.near} near` : undefined} role={row ? "img" : undefined}>
                    {(row ? pegs : Array(config.slots).fill(-1)).map((v, j) => (
                      <span key={j} className={s.dot} data-v={v} style={{ animationDelay: `${140 + j * 120}ms` }} />
                    ))}
                  </div>
                  <span className={s.left} data-wasted={row?.wasted || undefined}>
                    {row ? (row.fb.exact === config.slots ? "✓" : row.wasted ? "ruled out" : `${row.left} left`) : ""}
                  </span>
                </div>
              );
            })}
          </div>
          {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Locked" : result!.guesses <= 3 ? "Genius" : "Cracked"} />}
        </div>

        <div className={s.side}>
          <SpeedMeter ms={120_000} frozen={done} label={`Speed bonus ${formatTime(result ? result.ms : clock.shownMs)}`} />
          {!done ? (
            <>
              <div className={s.palette} style={{ ["--n" as string]: config.colors }}>
                {Array.from({ length: config.colors }, (_, c) => (
                  <button key={c} type="button" className={`${k.tile} ${s.swatch}`} style={paint(PEG_HUES[c]!)} onClick={() => place(c)} data-dim={(!config.repeats && cur.includes(c)) || undefined} aria-label={PEG_NAMES[c]}>
                    <PegMark c={c} />
                    <span className={`${s.key} ${k.keys}`}>{c + 1}</span>
                  </button>
                ))}
              </div>
              <div className={s.actions}>
                <button type="button" className={`${k.quiet} ${s.tall}`} onClick={backspace} disabled={cur.every((c) => c === null)}>
                  Delete
                </button>
                <button type="button" className={k.next} onClick={check} disabled={!full}>
                  {full ? "Check" : `Pick ${cur.filter((c) => c === null).length} more`}
                </button>
              </div>
              <p className={k.hint}>
                <span className={s.dot} data-v={2} data-key /> right place &nbsp; <span className={s.dot} data-v={1} data-key /> right colour, wrong place
                {config.repeats && " · colours can repeat"}
              </p>
            </>
          ) : (
            <div className={s.after}>
              <p className={s.note}>
                {cracked ? (
                  <>
                    Cracked in <b>{result!.guesses}</b> guess{result!.guesses === 1 ? "" : "es"}.
                  </>
                ) : (
                  "Out of guesses. Logic left " + (leftNow === 1 ? "just one code." : `${leftNow} codes.`)
                )}
              </p>
              <button type="button" className={k.next} onClick={onNext} ref={focusNoScroll}>
                {last ? "See results" : "Next code"} →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
