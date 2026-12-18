"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { compactRounds, createPuzzle, type Find, judge, RANKS, rankOf, scoreFind, streakAt, TIME_MS, type Verdict } from "./logic";
import s from "./Wheel.module.css";

const SAY: Record<Exclude<Verdict, "ok" | "bonus">, string> = {
  short: "Four letters at least",
  centre: "Use the centre letter",
  letters: "Only the wheel's letters",
  word: "Not in our word list",
  dupe: "Already found",
};
/** Slot positions on a 300×300 wheel: 0 is the centre, 1..7 around it from the top. */
const R = 108;
const pos = (slot: number) => (slot === 0 ? { x: 150, y: 150 } : { x: 150 + R * Math.cos(((slot - 1) / 7) * 2 * Math.PI - Math.PI / 2), y: 150 + R * Math.sin(((slot - 1) / 7) * 2 * Math.PI - Math.PI / 2) });

type Flash = { n: number; kind: "good" | "bad" | "pangram"; text: string };

export function WheelGame({ seed, onFinish }: GameViewProps) {
  const p = useMemo(() => createPuzzle(seed), [seed]);
  // order[k] = which outer letter sits in slot k+1; shuffling permutes it.
  const [order, setOrder] = useState(() => p.outer.map((_, i) => i));
  const [path, setPath] = useState<number[]>([]); // slots tapped (0 = centre, 1..7 outer)
  const [finds, setFinds] = useState<Find[]>([]);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [over, setOver] = useState(false);
  const [rankUp, setRankUp] = useState<number | null>(null);
  const findsRef = useRef<Find[]>([]);
  const brokeAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const found = useMemo(() => new Set(finds.map((f) => f.word)), [finds]);
  const letterAt = useCallback((slot: number) => (slot === 0 ? p.centre : p.outer[order[slot - 1]!]!), [p, order]);
  const word = path.map(letterAt).join("");
  const counted = finds.filter((f) => p.words.includes(f.word)).length;
  const score = sumPoints(finds);
  const rank = rankOf(finds.filter((f) => p.words.includes(f.word)).reduce((t, f) => t + f.base, 0), p.total);

  useEffect(() => {
    gameStart.current = performance.now();
    const id = window.setTimeout(() => setOver(true), TIME_MS);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (over) {
      sfx.timeUp();
      setPath([]);
    }
  }, [over]);

  const tap = useCallback(
    (slot: number) => {
      if (over) return;
      setPath((pp) => (pp.length >= 14 ? pp : [...pp, slot]));
      sfx.select(slot);
    },
    [over],
  );
  const erase = useCallback(() => {
    if (over) return;
    setPath((pp) => pp.slice(0, -1));
    sfx.back();
  }, [over]);
  const shuffle = useCallback(() => {
    if (over) return;
    setOrder((o) => {
      // Rotate by a random-looking but never-zero amount, then swap a pair, so it always visibly changes.
      const k = 2 + ((o[0]! + o.length) % 4);
      const r = [...o.slice(k), ...o.slice(0, k)];
      [r[1], r[4]] = [r[4]!, r[1]!];
      return r;
    });
    sfx.whoosh();
  }, [over]);

  const submit = useCallback(() => {
    if (over || !word) return;
    const v = judge(p, word, found);
    if (v === "ok" || v === "bonus") {
      const now = performance.now() - gameStart.current;
      const f = scoreFind(p, word, now, streakAt(findsRef.current, now, brokeAt.current));
      const before = rankOf(findsRef.current.filter((x) => p.words.includes(x.word)).reduce((t, x) => t + x.base, 0), p.total);
      findsRef.current = [...findsRef.current, f];
      setFinds(findsRef.current);
      const after = rankOf(findsRef.current.filter((x) => p.words.includes(x.word)).reduce((t, x) => t + x.base, 0), p.total);
      setFlash({ n: performance.now(), kind: f.pangram ? "pangram" : "good", text: f.pangram ? "All eight letters!" : v === "bonus" ? "Bonus word" : word.length >= 7 ? "Brilliant" : word.length >= 6 ? "Lovely" : word.length === 5 ? "Nice" : "Good" });
      if (after > before) {
        setRankUp(after);
        window.setTimeout(() => sfx.levelUp(), 260);
      }
      if (f.pangram) window.setTimeout(() => sfx.solved(), 200);
    } else {
      brokeAt.current = performance.now() - gameStart.current;
      setFlash({ n: performance.now(), kind: "bad", text: SAY[v] });
      sfx.wrong();
    }
    setPath([]);
  }, [over, word, p, found]);

  const done = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = findsRef.current;
    onFinish({ score: sumPoints(all), rounds: all.length ? compactRounds(all) : [{ points: 0, quality: 0 }], durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (over) {
        if (e.key === "Enter") done();
        return;
      }
      if (e.key === "Enter") return void (e.preventDefault(), submit());
      if (e.key === "Backspace") return void (e.preventDefault(), erase());
      if (e.key === " ") return void (e.preventDefault(), shuffle());
      if (e.key === "Escape") return void setPath([]);
      const ch = e.key.toUpperCase();
      if (ch === p.centre) return tap(0);
      const k = order.findIndex((o) => p.outer[o] === ch);
      if (k >= 0) tap(k + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [over, submit, erase, shuffle, tap, order, p, done]);

  const last = finds[finds.length - 1];
  let prompt: ReactNode = <span className={s.ask}>Every word needs <b className={s.cen}>{p.centre}</b></span>;
  if (over) prompt = <span className={s.ask}>Time!</span>;
  else if (flash && flash.kind !== "bad" && last)
    prompt = <PointsLine points={last.points} parts={[`${last.base - (last.pangram ? 300 : 0)} word`, ...(last.pangram ? ["300 all eight"] : [])]} multiplier={last.multiplier} />;

  const missed = over ? p.words.filter((w) => p.common.has(w) && !found.has(w)).sort((a, b) => b.length - a.length).slice(0, 12) : [];
  const pts = path.map(pos);

  return (
    <div className={s.game} data-testid="wheel" data-phase={over ? "over" : "play"} data-letters={p.centre + order.map((o) => p.outer[o]).join("")} data-sample={p.words.filter((w) => p.common.has(w)).slice(0, 12).join(",")}>
      <GameHud round={counted} label="Words" prompt={prompt} score={score} timer={over ? null : { key: "wheel", ms: TIME_MS, tone: "accent" }} />

      <div className={s.meter} aria-hidden>
        <span className={s.rank} key={rank} data-up={rank > 0 || undefined}>
          {RANKS[rank]!.name}
        </span>
        {RANKS.map((r, i) => (
          <span key={r.name} className={s.pip} data-on={i <= rank || undefined} data-now={i === rank || undefined} />
        ))}
        <span className={s.count}>
          <b className="num">{counted}</b> / {p.words.length}
        </span>
      </div>

      <div className={s.entry} data-kind={flash?.kind} key={flash?.n ?? 0}>
        {word ? (
          <span className={s.typed}>
            {[...word].map((ch, i) => (
              <span key={i} className={ch === p.centre ? s.cen : undefined}>
                {ch}
              </span>
            ))}
          </span>
        ) : flash && !over ? (
          <span className={s.say} data-kind={flash.kind}>
            {flash.kind !== "bad" && last ? `${last.word} · ${flash.text}` : flash.text}
          </span>
        ) : (
          <span className={s.placeholder}>{over ? "" : "Tap letters to make a word"}</span>
        )}
      </div>

      <div className={s.wheelWrap}>
        <div className={s.wheel} data-over={over || undefined}>
          <svg className={s.lines} viewBox="0 0 300 300" aria-hidden>
            <circle cx="150" cy="150" r={R} fill="none" stroke="#a8cf6e" strokeOpacity="0.16" strokeWidth="2" strokeDasharray="2 7" />
            {pts.length > 1 && <polyline points={pts.map((q) => `${q.x},${q.y}`).join(" ")} fill="none" stroke="#a8cf6e" strokeOpacity="0.7" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />}
          </svg>
          {order.map((o, k) => {
            const q = pos(k + 1);
            const used = path.includes(k + 1);
            return (
              <button
                key={o}
                type="button"
                className={s.letter}
                data-used={used || undefined}
                data-letter={p.outer[o]}
                style={{ left: `${(q.x / 300) * 100}%`, top: `${(q.y / 300) * 100}%` }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  tap(k + 1);
                }}
                onClick={(e) => e.detail === 0 && tap(k + 1)}
                disabled={over}
              >
                {p.outer[o]}
              </button>
            );
          })}
          <button
            type="button"
            className={s.centre}
            data-used={path.includes(0) || undefined}
            data-letter={p.centre}
            onPointerDown={(e) => {
              e.preventDefault();
              tap(0);
            }}
            onClick={(e) => e.detail === 0 && tap(0)}
            disabled={over}
          >
            {p.centre}
          </button>
          {flash?.kind === "pangram" && <span key={flash.n} className={s.burst} aria-hidden />}
          {rankUp !== null && (
            <span key={`r${rankUp}-${finds.length}`} className={s.rankUp} onAnimationEnd={() => setRankUp(null)}>
              {RANKS[rankUp]!.name}!
            </span>
          )}
        </div>
      </div>

      {over ? (
        <div className={s.over}>
          <p className={s.overLine}>
            You found <b>{counted}</b> of {p.words.length} words{finds.length > counted ? ` (+${finds.length - counted} bonus)` : ""}.
          </p>
          {missed.length > 0 && (
            <p className={s.missed}>
              <span className={s.dim}>Missed: </span>
              {missed.join(" · ")}
            </p>
          )}
          <button type="button" className={s.primary} onClick={done} autoFocus>
            See results
          </button>
        </div>
      ) : (
        <div className={s.controls}>
          <button type="button" className={s.ghost} onClick={erase} disabled={!path.length}>
            Delete
          </button>
          <button type="button" className={s.ghost} onClick={shuffle} aria-label="Shuffle the letters">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
              <path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.6M20 4v4.6h-4.6M20 12a8 8 0 0 1-13.7 5.7L4 15.4M4 20v-4.6h4.6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button type="button" className={s.enter} onClick={submit} disabled={!path.length}>
            Enter
          </button>
        </div>
      )}

      <ul className={s.found} data-testid="wheel-found">
        {[...finds].reverse().map((f) => (
          <li key={f.word} className={s.chip} data-pangram={f.pangram || undefined} data-bonus={!p.words.includes(f.word) || undefined}>
            {f.word}
          </li>
        ))}
      </ul>
    </div>
  );
}
