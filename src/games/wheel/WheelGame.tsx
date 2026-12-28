"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { compactRounds, createPuzzle, type Find, judge, RANKS, rankOf, scoreFind, streakAt, TIME_MS, type Verdict } from "./logic";
import { Disc } from "./Disc";
import s from "./Wheel.module.css";

const SAY: Record<Exclude<Verdict, "ok" | "bonus">, string> = {
  short: "Four letters at least",
  centre: "Use the centre letter",
  letters: "Only the wheel's letters",
  word: "Not in our word list",
  dupe: "Already found",
};
/** A colour per outer letter. It keeps it when the wheel is shuffled, and in the word you build. */
const COLOURS: readonly HueId[] = ["ice", "violet", "pink", "ruby", "orange", "teal", "blue"];

type Flash = { n: number; kind: "good" | "bad" | "pangram"; text: string };
const LOUD = { good: "good", bad: "bad", pangram: "hero" } as const;

export function WheelGame({ seed, onFinish }: GameViewProps) {
  const p = useMemo(() => createPuzzle(seed), [seed]);
  // order[k] = which outer letter sits in slot k+1; shuffling permutes it.
  const [order, setOrder] = useState(() => p.outer.map((_, i) => i));
  const [turns, setTurns] = useState(0);
  const [path, setPath] = useState<number[]>([]); // slots tapped (0 = centre, 1..7 outer)
  const [finds, setFinds] = useState<Find[]>([]);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [over, setOver] = useState(false);
  const [rankUp, setRankUp] = useState<number | null>(null);
  const findsRef = useRef<Find[]>([]);
  const brokeAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts();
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
    setTurns((t) => t + 1);
    setOrder((o) => {
      // Rotate by a random-looking but never-zero amount, then swap a pair, so it always visibly changes.
      const by = 2 + ((o[0]! + o.length) % 4);
      const r = [...o.slice(by), ...o.slice(0, by)];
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
      burst({ x: 50, y: 56, tone: f.pangram ? "great" : "good", sparks: f.pangram ? 30 : 14, spread: f.pangram ? 210 : 130 });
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
  }, [over, word, p, found, burst]);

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
      const slot = order.findIndex((o) => p.outer[o] === ch);
      if (slot >= 0) tap(slot + 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [over, submit, erase, shuffle, tap, order, p, done]);

  const last = finds[finds.length - 1];
  let prompt: ReactNode = (
    <span className={s.rule}>
      <small>Every word needs</small> {p.centre}
    </span>
  );
  if (over) prompt = <span className={s.rule}>Time!</span>;
  else if (flash && flash.kind !== "bad" && last)
    prompt = <PointsLine points={last.points} parts={[`${last.base - (last.pangram ? 300 : 0)} word`, ...(last.pangram ? ["300 all eight"] : [])]} multiplier={last.multiplier} />;

  const missed = over ? p.words.filter((w) => p.common.has(w) && !found.has(w)).sort((a, b) => b.length - a.length).slice(0, 12) : [];
  const hue = (ch: string): HueId => (ch === p.centre ? "amber" : COLOURS[p.outer.indexOf(ch)]!);
  const part = p.total ? finds.filter((f) => p.words.includes(f.word)).reduce((t, f) => t + f.base, 0) / p.total : 0;

  return (
    <div className={s.game} data-testid="wheel" data-phase={over ? "over" : "play"} data-letters={p.centre + order.map((o) => p.outer[o]).join("")} data-sample={p.words.filter((w) => p.common.has(w)).slice(0, 12).join(",")}>
      <GameHud round={counted} label="Words" prompt={prompt} score={score} timer={over ? null : { key: "wheel", ms: TIME_MS, tone: "accent" }} />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} data-over={over || undefined}>
          <div className={s.entry}>
            {word ? (
              <span className={s.typed} style={{ ["--len" as string]: Math.max(6, word.length) }}>
                {[...word].map((ch, i) => (
                  <span key={i} className={k.tile} style={paint(hue(ch))}>
                    {ch}
                  </span>
                ))}
              </span>
            ) : flash && !over ? (
              <span key={flash.n} className={`${k.tile} ${s.say}`} data-tone={LOUD[flash.kind]}>
                {flash.kind !== "bad" && last ? `${last.word} · ${flash.text}` : flash.text}
              </span>
            ) : (
              !over && <span className={s.empty}>Tap letters to make a word</span>
            )}
          </div>

          <Disc outer={p.outer} centre={p.centre} order={order} turns={turns} path={path} hue={hue} part={part} disabled={over} onTap={tap} />

          <span className={s.rank} key={rank} data-up={rank > 0 || undefined}>
            <small>Rank</small>
            {RANKS[rank]!.name}
          </span>
          <span className={s.count}>
            <small>Found</small>
            <span>
              <b>{counted}</b> / {p.words.length}
            </span>
          </span>

          <Bursts bursts={bursts} />
          {rankUp !== null && !over && (
            <span key={`r${rankUp}`} className={`${k.tile} ${s.rankUp}`} data-tone="hero" onAnimationEnd={(e) => e.target === e.currentTarget && setRankUp(null)}>
              {RANKS[rankUp]!.name}!
            </span>
          )}
          {over && (
            <div className={s.over}>
              <p>
                You found <b>{counted}</b> of {p.words.length} words{finds.length > counted ? ` (+${finds.length - counted} bonus)` : ""}
              </p>
              {missed.length > 0 && (
                <>
                  <small>You missed</small>
                  <ul className={s.chips}>
                    {missed.map((w, i) => (
                      <li key={w} className={k.tile} data-tone="near" style={{ ["--i" as string]: i }}>
                        {w}
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </div>

        <div className={s.side}>
          {/* Only where there is room for it: on a phone the corner of the board says the rank. */}
          <ol className={s.ranks} aria-hidden>
            {RANKS.map((r, i) => (
              <li key={r.name} data-on={i <= rank || undefined} data-now={i === rank || undefined}>
                <svg viewBox="0 0 20 20">
                  <path d="M10 1.5L18 10L10 18.5L2 10Z" />
                  <path d="M10 1.5L18 10H2Z" fill="#fff" opacity="0.35" />
                </svg>
                {r.name}
              </li>
            ))}
          </ol>
          {over ? (
            <button type="button" className={k.next} onClick={done} ref={focusNoScroll}>
              See results <span aria-hidden>→</span>
            </button>
          ) : (
            <div className={s.controls}>
              <button type="button" className={k.quiet} onClick={erase} disabled={!path.length}>
                Delete
              </button>
              <button type="button" className={k.quiet} onClick={shuffle} aria-label="Shuffle the letters">
                <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden style={{ transform: `rotate(${turns * 180}deg)` }}>
                  <path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.6M20 4v4.6h-4.6M20 12a8 8 0 0 1-13.7 5.7L4 15.4M4 20v-4.6h4.6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <button type="button" className={k.next} onClick={submit} disabled={!path.length}>
                Enter
              </button>
            </div>
          )}
          <ul className={s.found} data-testid="wheel-found">
            {[...finds].reverse().map((f) => (
              <li key={f.word} className={k.tile} data-tone={f.pangram ? "hero" : p.words.includes(f.word) ? "good" : undefined}>
                {f.word}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
