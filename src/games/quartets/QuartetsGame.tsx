"use client";

import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import k from "@/games/kit/Stage.module.css";
import { createRng } from "@/platform/rng";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { check, finalScore, MISTAKES, puzzleFor } from "./logic";
import type { Group } from "./puzzles";
import { sfx } from "@/platform/sfx";
import s from "./Quartets.module.css";

/** `from` = the places its four words lay in when you found it: they gather from there. */
type Solved = { group: Group; level: number; revealed?: boolean; from?: number[] };

/** The four groups from easiest to hardest, as on the cover: gold first. None is ice, the colour of the words you hold. */
const LEVELS: readonly HueId[] = ["gold", "green", "pink", "ember"];
const at = (cell: number): CSSProperties => ({ ["--col" as string]: cell % 4, ["--row" as string]: Math.floor(cell / 4) });

export function QuartetsGame({ seed, onFinish }: GameViewProps) {
  const { puzzle, words: initial } = useMemo(() => puzzleFor(seed), [seed]);
  const [words, setWords] = useState(initial);
  const [picked, setPicked] = useState<string[]>([]);
  const [solved, setSolved] = useState<Solved[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [toast, setToast] = useState<{ text: string; n: number; near: boolean } | null>(null);
  const [shake, setShake] = useState(0);
  const [over, setOver] = useState<null | "won" | "lost">(null);
  const [bursts, burst] = useBursts();
  const previous = useRef<string[]>([]);
  const shuffles = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const say = (text: string, near: boolean) => setToast((t) => ({ text, n: (t?.n ?? 0) + 1, near }));

  const toggle = (w: string) => {
    if (over) return;
    if (picked.includes(w)) sfx.back();
    else if (picked.length < 4) sfx.select(picked.length);
    setPicked((p) => (p.includes(w) ? p.filter((x) => x !== w) : p.length < 4 ? [...p, w] : p));
  };

  const submit = () => {
    if (picked.length !== 4 || over) return;
    const g = check(puzzle, picked, previous.current);
    if (g.kind === "repeat") return say("Already guessed", true);
    previous.current.push([...picked].sort().join("|"));
    if (g.kind === "correct") {
      const next = [...solved, { group: g.group, level: g.level, from: picked.map((w) => solved.length * 4 + words.indexOf(w)) }];
      setSolved(next);
      window.setTimeout(() => burst({ x: 50, y: solved.length * 25 + 12.5, tone: "great", sparks: 18, spread: 170 }), 420);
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
    say(g.kind === "one-away" ? "One away…" : "Not a group", g.kind === "one-away");
    if (g.kind === "one-away") sfx.near();
    else sfx.wrong();
    if (m >= MISTAKES) {
      // Reveal the rest.
      const rest = puzzle.map((group, level) => ({ group, level, revealed: true })).filter((x) => !solved.some((y) => y.group === x.group));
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

  const left = MISTAKES - mistakes;

  return (
    <div className={s.game}>
      <GameHud
        round={found}
        rounds={4}
        label="Groups"
        prompt={over === "won" ? (mistakes === 0 ? "Flawless!" : "All four found") : over === "lost" ? "Out of mistakes" : "Find four groups of four"}
        score={found * 100 + (over === "won" ? Math.max(0, 200 - 50 * mistakes) : 0)}
      />
      <div className={`${k.duo} ${s.play}`}>
        <div className={`${k.stage} ${s.board}`} data-over={over ?? undefined}>
          <div className={s.field}>
            {solved.map((x, row) => (
              <div key={x.group.name} className={s.group} data-revealed={x.revealed || undefined} style={{ ...paint(LEVELS[x.level]!), ["--row" as string]: row, ["--wait" as string]: x.revealed ? row - found : 0 }}>
                {x.from?.map((cell, i) => (
                  <span key={cell} className={s.fly} style={{ ...at(cell), ["--to" as string]: i, ["--down" as string]: Math.floor(cell / 4) - row }} aria-hidden />
                ))}
                <div className={s.bar}>
                  <span className={s.name}>{x.group.name}</span>
                  <span className={s.members}>{x.group.words.join(", ")}</span>
                </div>
              </div>
            ))}
            {words.length > 0 && (
              <div className={s.grid} data-testid="quartets-grid">
                {words.map((w, i) => {
                  const on = picked.includes(w);
                  return (
                    <button key={w} type="button" className={s.cell} data-picked={on || undefined} onClick={() => toggle(w)} style={{ ...at(solved.length * 4 + i), ["--i" as string]: i }}>
                      <span
                        key={on ? `on${shake}` : "off"}
                        className={`${k.tile} ${s.tile}`}
                        style={{ ...(on ? paint("ice") : null), ["--chars" as string]: Math.max(w.length, 5) }}
                        data-on={on || undefined}
                        data-shake={(on && shake > 0) || undefined}
                      >
                        <span className={s.word} data-long={w.length > 8 || undefined}>
                          {w}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          <div className={s.fx}>
            <Bursts bursts={bursts} />
          </div>
          {toast && (
            <span key={toast.n} className={s.toast} data-near={toast.near || undefined}>
              {toast.text}
            </span>
          )}
        </div>

        <div className={s.side}>
          <div className={s.mistakes} role="img" aria-label={`${left} mistakes left`}>
            <span aria-hidden>Mistakes left</span>
            {Array.from({ length: MISTAKES }, (_, i) => (
              <span key={i} className={s.gem} data-gone={i >= left || undefined} />
            ))}
          </div>
          <div className={s.actions} data-over={over ?? undefined} inert={!!over}>
            <button type="button" className={k.quiet} onClick={shuffle}>
              Shuffle
            </button>
            <button type="button" className={k.quiet} onClick={() => setPicked([])} disabled={!picked.length} aria-label="Deselect all">
              Deselect
            </button>
            <button type="button" className={`${k.next} ${s.submit}`} onClick={submit} disabled={picked.length !== 4}>
              Submit
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
