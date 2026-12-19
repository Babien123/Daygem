"use client";

import { Spark } from "@/games/kit/Juice";

import { useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { createRng } from "@/platform/rng";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { check, finalScore, MISTAKES, puzzleFor } from "./logic";
import type { Group } from "./puzzles";
import { sfx } from "@/platform/sfx";
import s from "./Quartets.module.css";

type Solved = { group: Group; level: number; revealed?: boolean };

export function QuartetsGame({ seed, onFinish }: GameViewProps) {
  const { puzzle, words: initial } = useMemo(() => puzzleFor(seed), [seed]);
  const [words, setWords] = useState(initial);
  const [picked, setPicked] = useState<string[]>([]);
  const [solved, setSolved] = useState<Solved[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [toast, setToast] = useState<{ text: string; n: number } | null>(null);
  const [shake, setShake] = useState(0);
  const [over, setOver] = useState<null | "won" | "lost">(null);
  const previous = useRef<string[]>([]);
  const shuffles = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const say = (text: string) => setToast((t) => ({ text, n: (t?.n ?? 0) + 1 }));

  const toggle = (w: string) => {
    if (over) return;
    if (picked.includes(w)) sfx.back();
    else if (picked.length < 4) sfx.select(picked.length);
    setPicked((p) => (p.includes(w) ? p.filter((x) => x !== w) : p.length < 4 ? [...p, w] : p));
  };

  const submit = () => {
    if (picked.length !== 4 || over) return;
    const g = check(puzzle, picked, previous.current);
    if (g.kind === "repeat") return say("Already guessed");
    previous.current.push([...picked].sort().join("|"));
    if (g.kind === "correct") {
      const next = [...solved, { group: g.group, level: g.level }];
      setSolved(next);
      setWords((ws) => ws.filter((w) => !g.group.words.includes(w)));
      setPicked([]);
      if (next.length === 4) {
        sfx.solved();
        setOver("won");
      } else sfx.correct(next.length);
      return;
    }
    const m = mistakes + 1;
    setMistakes(m);
    setShake((n) => n + 1);
    say(g.kind === "one-away" ? "One away…" : "Not a group");
    if (g.kind === "one-away") sfx.near();
    else sfx.wrong();
    if (m >= MISTAKES) {
      // Reveal the rest.
      const rest = puzzle.map((group, level) => ({ group, level, revealed: true })).filter((x) => !solved.some((s) => s.group === x.group));
      setSolved([...solved, ...rest]);
      setWords([]);
      setPicked([]);
      setOver("lost");
    }
  };

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const found = solved.filter((x) => !x.revealed).length;
      const { groups, bonus } = finalScore(found, mistakes);
      const rounds: RoundOutcome[] = groups.map(({ quality, points }) => ({ quality, points }));
      if (bonus) rounds[rounds.length - 1] = { ...rounds[rounds.length - 1]!, points: rounds[rounds.length - 1]!.points + bonus };
      onFinish({ perfect: mistakes === 0 && !solved.some((x) => x.revealed), score: rounds.reduce((t, r) => t + r.points, 0), rounds, durationMs: Math.round(performance.now() - gameStart.current) });
    }, 3200);
    return () => window.clearTimeout(id);
  }, [over, solved, mistakes, onFinish]);

  const shuffle = () => {
    const rng = createRng(`shuffle:${seed}:${++shuffles.current}`);
    setWords((ws) => rng.shuffle(ws));
    sfx.flip();
  };

  const found = solved.filter((x) => !x.revealed).length;

  return (
    <div className={s.game}>
      <GameHud
        round={found}
        rounds={4}
        label="Groups"
        prompt={over === "won" ? (mistakes === 0 ? "Flawless!" : "All four found") : over === "lost" ? "Out of mistakes" : "Find four groups of four"}
        score={found * 100 + (over === "won" ? Math.max(0, 200 - 50 * mistakes) : 0)}
        timer={null}
      />
      <div className={s.board}>
        {solved.map((x) => (
          <div key={x.group.name} className={s.solved} data-level={x.level} data-revealed={x.revealed || undefined}>
            <span className={s.groupName}>{x.group.name}</span>
            <span className={s.groupWords}>{x.group.words.join(", ")}</span>
            {!x.revealed && <Spark tone="great" sparks={14} spread={120} />}
          </div>
        ))}
        {words.length > 0 && (
          <div className={s.grid} data-testid="quartets-grid">
            {words.map((w, i) => (
              <button
                key={w}
                type="button"
                className={s.tile}
                data-picked={picked.includes(w) || undefined}
                data-shake={picked.includes(w) && shake ? shake % 2 : undefined}
                onClick={() => toggle(w)}
                style={{ animationDelay: `${i * 18}ms` }}
                data-long={w.length > 7 || undefined}
              >
                {w}
              </button>
            ))}
          </div>
        )}
        {toast && (
          <span key={toast.n} className={s.toast}>
            {toast.text}
          </span>
        )}
      </div>
      <div className={s.mistakes} aria-label={`${MISTAKES - mistakes} mistakes left`}>
        Mistakes left
        {Array.from({ length: MISTAKES }, (_, i) => (
          <span key={i} className={s.dot} data-on={i < MISTAKES - mistakes} />
        ))}
      </div>
      {!over && (
        <div className={s.actions}>
          <button type="button" className={s.ghost} onClick={shuffle}>
            Shuffle
          </button>
          <button type="button" className={s.ghost} onClick={() => setPicked([])} disabled={!picked.length}>
            Deselect all
          </button>
          <button type="button" className={s.submit} onClick={submit} disabled={picked.length !== 4}>
            Submit
          </button>
        </div>
      )}
    </div>
  );
}
