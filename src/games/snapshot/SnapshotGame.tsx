"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import beside from "@/games/headcount/beside.module.css";
import { GameHud } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { BigTitle, Toy } from "@/games/pairs/toys";
import toys from "@/games/pairs/toys.module.css";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { ANSWER_MS, type Choice, createScenes, PERFECT_SCENE, type Question, QUESTIONS_PER_SCENE, type Reply, scoreReply } from "./logic";
import s from "./Snapshot.module.css";

type Phase = "intro" | "show" | "shutter" | "ask" | "feedback" | "reveal" | "over";
const INTRO_MS = 1100;
const SHUTTER_MS = 450;
const RIGHT_MS = 750;
const WRONG_MS = 1600;
const REVEAL_MS = 1900;
const OVER_MS = 1300;

/** An answer's picture. What the question already told you is filled in: "What colour was the star?" shows four stars. */
function ChoiceFace({ c, q }: { c: Choice; q: Question }) {
  if (c.count >= 0) return <span className={s.count}>{c.count}</span>;
  return (
    <>
      <span className={`${toys.cream} ${s.chip}`}>
        <Toy shape={c.shape ?? q.shape ?? "circle"} colour={c.colour ?? q.colour ?? "plain"} className={s.chipToy} />
      </span>
      {!c.shape && c.colour && <span className={s.optLabel}>{c.colour}</span>}
    </>
  );
}

function choiceLabel(c: Choice) {
  if (c.count >= 0) return String(c.count);
  return [c.colour, c.shape].filter(Boolean).join(" ");
}

export function SnapshotGame({ seed, onFinish }: GameViewProps) {
  const scenes = useMemo(() => createScenes(seed), [seed]);
  const [si, setSi] = useState(0);
  const scene = scenes[si]!;
  const [qi, setQi] = useState(0);
  const q: Question = scene.questions[qi]!;
  const [phase, setPhase] = useState<Phase>("intro");
  const phaseRef = useRef<Phase>("intro");
  const go = (p: Phase) => {
    phaseRef.current = p;
    setPhase(p);
  };
  const [replies, setReplies] = useState<Reply[]>([]);
  const repliesRef = useRef<Reply[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [bonuses, setBonuses] = useState<number[]>([]);
  const bonusesRef = useRef<number[]>([]);
  const askedAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  const reply = useCallback(
    (choice: number | null) => {
      if (phaseRef.current !== "ask") return;
      const right = choice === q.answer;
      const r = scoreReply(right, performance.now() - askedAt.current, streakOf(repliesRef.current, (x) => x.right));
      repliesRef.current = [...repliesRef.current, r];
      setReplies(repliesRef.current);
      setPicked(choice);
      if (choice === null) sfx.timeUp();
      go("feedback");
    },
    [q],
  );
  const replyRef = useRef(reply);
  replyRef.current = reply;

  useEffect(() => {
    let ms = 0;
    let next: () => void = () => {};
    if (phase === "intro") {
      ms = INTRO_MS;
      next = () => {
        sfx.whoosh();
        go("show");
      };
    } else if (phase === "show") {
      ms = scene.showMs;
      next = () => {
        sfx.flip();
        go("shutter");
      };
    } else if (phase === "shutter") {
      ms = SHUTTER_MS;
      next = () => {
        askedAt.current = performance.now();
        go("ask");
      };
    } else if (phase === "ask") {
      ms = ANSWER_MS;
      next = () => replyRef.current(null);
    } else if (phase === "feedback") {
      const last = repliesRef.current[repliesRef.current.length - 1];
      ms = last?.right ? RIGHT_MS : WRONG_MS;
      next = () => {
        setPicked(null);
        if (qi + 1 < scene.questions.length) {
          setQi(qi + 1);
          askedAt.current = performance.now();
          go("ask");
          return;
        }
        const mine = repliesRef.current.slice(-QUESTIONS_PER_SCENE);
        if (mine.every((r) => r.right)) {
          bonusesRef.current = [...bonusesRef.current, PERFECT_SCENE];
          setBonuses(bonusesRef.current);
          sfx.levelUp();
        }
        go("reveal");
      };
    } else if (phase === "reveal") {
      ms = REVEAL_MS;
      next = () => {
        if (si + 1 >= scenes.length) return go("over");
        setQi(0);
        setSi(si + 1);
        go("intro");
      };
    } else if (phase === "over") {
      ms = OVER_MS;
      next = () => {
        if (finished.current) return;
        finished.current = true;
        const all = repliesRef.current;
        onFinish({
          score: sumPoints(all) + bonusesRef.current.reduce((a, b) => a + b, 0),
          rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
          durationMs: Math.round(performance.now() - gameStart.current),
        });
      };
    } else return;
    const id = window.setTimeout(next, ms);
    return () => window.clearTimeout(id);
  }, [phase, qi, si, scene, scenes.length, onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== "ask" || q.kind === "where") return;
      const n = Number(e.key);
      if (n >= 1 && n <= q.options.length) replyRef.current(n - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q]);

  const score = sumPoints(replies) + bonuses.reduce((a, b) => a + b, 0);
  const last = replies[replies.length - 1];
  const asking = phase === "ask" || phase === "feedback";
  const showItems = phase === "show" || phase === "reveal" || phase === "over";
  const sceneRight = replies.slice(-QUESTIONS_PER_SCENE).filter((r) => r.right).length;
  /** Cells the questions were about, lit up when the scene comes back. */
  const subjects = new Set(scene.questions.map((x) => (x.kind === "where" ? x.answer : x.kind === "what" ? x.cell : -1)));
  scene.cells.forEach((c, i) => {
    if (!c) return;
    for (const x of scene.questions) {
      if ((x.kind === "colour" || x.kind === "countShape") && x.shape === c.shape) subjects.add(i);
      if ((x.kind === "shape" || x.kind === "countColour") && x.colour === c.colour) subjects.add(i);
    }
  });

  let prompt = "Remember everything";
  if (phase === "intro") prompt = `Scene ${si + 1}`;
  else if (asking) prompt = `Question ${qi + 1} of ${scene.questions.length}`;
  else if (phase === "reveal") prompt = `${sceneRight} of ${scene.questions.length} right`;
  else if (phase === "over") prompt = "That's a wrap";

  const perfect = sceneRight === scene.questions.length;

  return (
    <div className={s.game} data-testid="snapshot" data-phase={phase} data-kind={q.kind} data-answer={q.answer} data-scene={si} data-q={qi}>
      <GameHud
        round={si + 1}
        rounds={scenes.length}
        label="Scene"
        prompt={prompt}
        score={score}
        timer={phase === "show" ? { key: `s${si}`, ms: scene.showMs, tone: "accent" } : phase === "ask" ? { key: `q${si}-${qi}`, ms: ANSWER_MS } : null}
      />
      <div className={k.duo}>
        <div className={k.fit}>
          <div className={`${k.stage} ${s.frame}`} data-phase={phase} data-won={(phase === "reveal" && perfect) || undefined} style={{ "--cols": scene.cols, "--rows": scene.rows, "--ratio": scene.cols / scene.rows } as CSSProperties}>
            <div className={s.grid} key={`g${si}`} role="group" aria-label="Scene">
              {scene.cells.map((c, i) => {
                const where = asking && q.kind === "where";
                const state =
                  phase === "feedback" && q.kind === "where"
                    ? i === q.answer
                      ? "answer"
                      : i === picked
                        ? "wrong"
                        : undefined
                    : asking && q.kind === "what" && i === q.cell
                      ? "focus"
                      : phase === "reveal" && subjects.has(i)
                        ? "subject"
                        : undefined;
                const showHere = showItems || (phase === "feedback" && q.kind === "where" && i === q.answer);
                return (
                  <button
                    key={i}
                    type="button"
                    className={s.cell}
                    data-state={state}
                    data-open={showHere || undefined}
                    data-live={(phase === "ask" && where) || undefined}
                    data-testid="snapshot-cell"
                    data-cell={i}
                    disabled={!(phase === "ask" && where)}
                    style={{ "--d": `${(Math.floor(i / scene.cols) + (i % scene.cols)) * 40}ms` } as CSSProperties}
                    onClick={() => reply(i)}
                    aria-label={`Spot ${i + 1}`}
                  >
                    <span className={s.lid} />
                    <span className={`${toys.cream} ${s.print}`} data-dim={(phase === "reveal" && c !== null && !subjects.has(i)) || undefined}>
                      {c && showHere && <Toy shape={c.shape} colour={c.colour} className={s.toy} />}
                    </span>
                    {state === "focus" && <span className={s.focusMark}>?</span>}
                    {state === "answer" && last?.right && <Spark tone="great" sparks={12} spread={70} />}
                  </button>
                );
              })}
            </div>
            {/* What you see in a camera: four corners round the picture. */}
            <svg className={s.finder} aria-hidden>
              {["tl", "tr", "bl", "br"].map((c) => (
                <path key={c} data-c={c} d="M3 26 V13 Q3 3 13 3 H26" />
              ))}
            </svg>
            {phase === "shutter" && (
              <svg viewBox="-50 -50 100 100" preserveAspectRatio="xMidYMid slice" className={s.shutter} style={{ animationDuration: `${SHUTTER_MS}ms` }} aria-hidden>
                <defs>
                  <linearGradient id="snap-blade" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#ff8ba2" />
                    <stop offset="0.5" stopColor="#e2315f" />
                    <stop offset="1" stopColor="#9a1238" />
                  </linearGradient>
                </defs>
                {/* Six blades that slide in to the middle and out again. */}
                {Array.from({ length: 6 }, (_, i) => (
                  <g key={i} transform={`rotate(${i * 60})`}>
                    <path d="M0 0 L-90 -52 L-90 80 L46 80 Z" fill="url(#snap-blade)" stroke="#ffc2cd" strokeWidth="0.7" className={s.blade} style={{ animationDuration: `${SHUTTER_MS}ms` }} />
                  </g>
                ))}
              </svg>
            )}
            {phase === "intro" && (
              <BigTitle key={`i${si}`} ms={INTRO_MS} sub={`${(scene.showMs / 1000).toFixed(1)} seconds to look`}>
                {scene.cells.filter(Boolean).length} things
              </BigTitle>
            )}
          </div>
        </div>

        <div className={`${s.side} ${asking ? beside.roomy : beside.large}`}>
          <div className={s.question} aria-live="polite">
            {asking ? (
              <span className={s.qText} key={`q${si}-${qi}`}>
                {q.kind !== "what" && (
                  <span className={`${toys.cream} ${s.qChip}`}>
                    <Toy shape={q.shape ?? "circle"} colour={q.colour ?? "plain"} className={s.chipToy} />
                  </span>
                )}
                {q.text}
              </span>
            ) : phase === "reveal" ? (
              <span className={s.qText} data-tone={perfect ? "good" : undefined}>
                {perfect ? `Perfect scene +${PERFECT_SCENE}` : "Here's how it looked"}
              </span>
            ) : (
              <p className={`${k.hint} ${beside.hint}`}>{phase === "show" ? "Shapes, colours, places" : phase === "over" ? `${replies.filter((r) => r.right).length} of ${replies.length} right` : " "}</p>
            )}
          </div>

          <div className={s.options} data-hidden={!asking || q.kind === "where" || undefined}>
            {(asking && q.kind !== "where" ? q.options : [0, 1, 2, 3].map(() => null)).map((c, n) => {
              const state = phase === "feedback" && c ? (n === q.answer ? "answer" : n === picked ? "picked" : "dim") : undefined;
              return (
                <button
                  key={`${si}-${qi}-${n}`}
                  type="button"
                  className={`${k.tile} ${s.opt}`}
                  data-state={state}
                  data-tone={state === "answer" ? "good" : state === "picked" ? "bad" : undefined}
                  data-on={state === "answer" || undefined}
                  data-dim={state === "dim" || undefined}
                  data-testid="snapshot-option"
                  data-index={n}
                  disabled={phase !== "ask" || !c}
                  onClick={() => reply(n)}
                  aria-label={c ? choiceLabel(c) : undefined}
                  tabIndex={c ? 0 : -1}
                  style={{ "--d": `${n * 45}ms` } as CSSProperties}
                >
                  {c && <ChoiceFace c={c} q={q} />}
                  {c && <span className={`${k.keycap} ${s.key}`}>{n + 1}</span>}
                </button>
              );
            })}
          </div>

          <div className={k.foot}>
            {phase === "feedback" && last?.right ? (
              <PointsLine points={last.points} parts={["100", `${last.speed} speed`]} multiplier={last.multiplier} />
            ) : phase === "feedback" && last ? (
              <Miss>{picked === null ? "Out of time" : "Not quite"}</Miss>
            ) : asking && q.kind === "where" ? (
              <p className={`${k.hint} ${beside.hint}`}>Tap the spot</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
