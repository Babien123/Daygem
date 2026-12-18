"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { logicKit as k, SolveBurst, SpeedMeter, useClock, usePuzzleRun } from "@/games/kit/logic-kit";
import { formatTime, type PuzzleScore, scoreParts } from "@/games/kit/logic-score";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { allCodes, candidates, type Config, createPuzzle, type Feedback, feedback, scoreCode } from "./logic";
import s from "./Codebreak.module.css";

export const PEG_COLORS = ["#ef6b6b", "#f2a25c", "#f0d264", "#6fd08c", "#6aa6f5", "#b48cf2"];
export const PEG_NAMES = ["Red", "Orange", "Yellow", "Green", "Blue", "Purple"];

/** A small dark shape in every peg so colours never have to be told apart by hue alone. */
export function PegMark({ c }: { c: number }) {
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
      <g fill="rgba(0,0,0,0.32)">{d}</g>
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

function Code({ config, secret, pool, round, rounds, total, result, last, onDone, onNext }: { config: Config; secret: number[]; pool: number[][]; round: number; rounds: number; total: number; result?: Score; last: boolean; onDone: (r: Score) => void; onNext: () => void }) {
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
        timer={null}
      />
      <div className={k.stats}>
        <span>
          Time <b className="num">{formatTime(result ? result.ms : clock.shownMs)}</b>
        </span>
        <span data-warn={config.maxGuesses - rows.length <= 2 || undefined}>
          Guesses left <b>{config.maxGuesses - rows.length}</b>
        </span>
        <span data-good={leftNow === 1 || undefined}>
          Possible <b data-testid="codebreak-left">{leftNow}</b>
        </span>
      </div>
      <SpeedMeter ms={120_000} frozen={done} />
      <div className={s.wrap}>
        <div className={s.secret} data-open={done || undefined} data-cracked={cracked || undefined} data-testid="codebreak" data-secret={secret.join(",")} data-repeats={config.repeats || undefined}>
          <span className={s.secretLabel}>{done ? (cracked ? "Cracked" : "The code was") : "Secret"}</span>
          <div className={s.pegs}>
            {secret.map((c, i) => (
              <span key={i} className={s.secretPeg} style={{ animationDelay: `${i * 110}ms`, ["--c" as string]: PEG_COLORS[c] }}>
                <span className={s.back}>?</span>
                <span className={s.front}>
                  <PegMark c={c} />
                </span>
              </span>
            ))}
          </div>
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
                    const color = c !== null && c !== undefined ? PEG_COLORS[c] : undefined;
                    return current ? (
                      <button
                        key={i}
                        type="button"
                        className={s.peg}
                        data-filled={color ? true : undefined}
                        data-cursor={cursor === i || undefined}
                        style={color ? { ["--c" as string]: color } : undefined}
                        onClick={() => clearSlot(i)}
                        aria-label={`Slot ${i + 1}${c !== null && c !== undefined ? `, ${PEG_NAMES[c]}` : ", empty"}`}
                      >
                        {c !== null && c !== undefined && <PegMark c={c} />}
                      </button>
                    ) : (
                      <span key={i} className={s.peg} data-filled={color ? true : undefined} style={color ? { ["--c" as string]: color } : undefined}>
                        {c !== null && c !== undefined && <PegMark c={c} />}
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
                  {row ? (row.fb.exact === config.slots ? "✓" : row.wasted ? "✕ not possible" : `${row.left} left`) : ""}
                </span>
              </div>
            );
          })}
        </div>
        {tone && <SolveBurst tone={tone} word={tone === "miss" ? "Locked" : result!.guesses <= 3 ? "Genius" : "Cracked"} />}
      </div>
      {!done ? (
        <>
          <div className={s.palette} style={{ gridTemplateColumns: `repeat(${config.colors}, 1fr)` }}>
            {Array.from({ length: config.colors }, (_, c) => (
              <button
                key={c}
                type="button"
                className={s.swatch}
                style={{ ["--c" as string]: PEG_COLORS[c] }}
                onClick={() => place(c)}
                data-used={(!config.repeats && cur.includes(c)) || undefined}
                aria-label={PEG_NAMES[c]}
              >
                <PegMark c={c} />
                <span className={`${s.key} ${k.keys}`}>{c + 1}</span>
              </button>
            ))}
          </div>
          <div className={s.actions}>
            <button type="button" className={k.ghostBtn} onClick={backspace} disabled={cur.every((c) => c === null)}>
              Delete
            </button>
            <button type="button" className={s.check} onClick={check} disabled={!full}>
              {full ? "Check" : `Pick ${cur.filter((c) => c === null).length} more`}
            </button>
          </div>
          <p className={k.hint}>
            <span className={s.legendExact} /> right colour, right place · <span className={s.legendNear} /> right colour, wrong place
            {config.repeats ? " · colours can repeat" : " · no repeats"}
          </p>
        </>
      ) : (
        <div className={k.footer}>
          <span className={k.note}>
            {cracked ? (
              <>
                Cracked in <b>{result!.guesses}</b> guess{result!.guesses === 1 ? "" : "es"}.
              </>
            ) : (
              "Out of guesses. Logic left " + (leftNow === 1 ? "just one code." : `${leftNow} codes.`)
            )}
          </span>
          <button type="button" className={k.next} onClick={onNext} autoFocus>
            {last ? "See results" : "Next code"} →
          </button>
        </div>
      )}
    </div>
  );
}
