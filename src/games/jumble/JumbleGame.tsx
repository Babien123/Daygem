"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { accepts, createRounds, scoreSolve, SKIP_PENALTY_MS, type Solve, TIME_MS } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Jumble.module.css";

type Flash = { n: number; kind: "right" | "wrong" | "skip"; text: string };

export function JumbleGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [i, setI] = useState(0);
  const [slots, setSlots] = useState<number[]>([]);
  const [solves, setSolves] = useState<Solve[]>([]);
  const [left, setLeft] = useState(TIME_MS);
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [locked, setLocked] = useState(false);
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
      setLeft(Math.max(0, t));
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

  const advance = useCallback(() => {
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
        window.setTimeout(advance, 650);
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

  const secs = Math.ceil(left / 1000);
  const state = flash && locked ? flash.kind : undefined;

  return (
    <div className={s.game}>
      <GameHud round={solves.length} label="Solved" prompt={over ? "Time!" : <span className={s.clue}>Clue: <b>{r.clue}</b></span>} score={sumPoints(solves)} timer={null} />
      <div className={s.clock} data-low={secs <= 10 || undefined}>
        <span className={s.bar} style={{ transform: `scaleX(${left / TIME_MS})` }} />
        <span className={`${s.secs} num`}>{secs}s</span>
      </div>

      <div className={s.stage} data-state={state} key={`r${i}`}>
        {state === "right" && <Spark tone="good" sparks={16} spread={110} />}
        <div className={s.slots} data-testid="jumble-slots" style={{ ["--n" as string]: r.letters.length }}>
          {r.letters.map((_, pos) => {
            const tile = slots[pos];
            return (
              <button key={pos} type="button" className={s.slot} data-filled={tile !== undefined || undefined} onClick={() => unplace(pos)} disabled={tile === undefined} aria-label={tile === undefined ? `Empty ${pos + 1}` : `Remove ${r.letters[tile]}`}>
                {tile !== undefined && (state === "skip" ? r.word[pos] : r.letters[tile])}
                {tile === undefined && state === "skip" && <span className={s.reveal}>{r.word[pos]}</span>}
              </button>
            );
          })}
        </div>
        {flash && (
          <span key={flash.n} className={s.toast} data-kind={flash.kind}>
            {flash.text}
          </span>
        )}
      </div>

      <div className={s.tiles} data-testid="jumble-tiles" data-word={r.word} style={{ ["--n" as string]: r.letters.length }}>
        {r.letters.map((ch, k) => (
          <button
            key={`${i}-${k}`}
            type="button"
            className={s.tile}
            data-used={slots.includes(k) || undefined}
            onPointerDown={(e) => {
              e.preventDefault();
              place(k);
            }}
            disabled={slots.includes(k) || over}
            style={{ animationDelay: `${k * 40}ms` }}
            aria-label={`Letter ${ch}`}
          >
            {ch}
          </button>
        ))}
      </div>

      <div className={s.footer}>
        <span className={s.hint}>Tap letters or just type. Tap a placed letter to take it back.</span>
        <button type="button" className={s.ghost} onClick={skip} disabled={over || locked}>
          Skip (−5 s)
        </button>
      </div>
    </div>
  );
}
