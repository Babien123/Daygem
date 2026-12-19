"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { Glyph, GLYPH_HEX } from "@/games/kit/memory-glyphs";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import { streakOf, sumPoints } from "@/games/kit/scoring";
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
const NEUTRAL = "#c9c9d1";

function ChoiceFace({ c }: { c: Choice }) {
  if (c.count >= 0) return <span className={s.count}>{c.count}</span>;
  if (c.shape && c.colour) return <Glyph shape={c.shape} colour={GLYPH_HEX[c.colour]} className={s.optGlyph} />;
  if (c.shape) return <Glyph shape={c.shape} colour={NEUTRAL} className={s.optGlyph} />;
  if (c.colour)
    return (
      <>
        <span className={s.swatch} style={{ background: GLYPH_HEX[c.colour] }} />
        <span className={s.optLabel}>{c.colour}</span>
      </>
    );
  return null;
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
      const k = Number(e.key);
      if (k >= 1 && k <= q.options.length) replyRef.current(k - 1);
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

      <div className={s.frame} data-phase={phase}>
        <span className={s.corner} data-c="tl" />
        <span className={s.corner} data-c="tr" />
        <span className={s.corner} data-c="bl" />
        <span className={s.corner} data-c="br" />
        <div className={s.grid} key={`g${si}`} style={{ "--cols": scene.cols, "--rows": scene.rows } as CSSProperties} role="group" aria-label="Scene">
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
                data-testid="snapshot-cell"
                data-cell={i}
                disabled={!(phase === "ask" && where)}
                style={{ "--d": `${(Math.floor(i / scene.cols) + (i % scene.cols)) * 40}ms` } as CSSProperties}
                onClick={() => reply(i)}
                aria-label={`Spot ${i + 1}`}
              >
                {c && showHere && (
                  <span className={s.item} data-dim={phase === "reveal" && !subjects.has(i) ? true : undefined}>
                    <Glyph shape={c.shape} colour={GLYPH_HEX[c.colour]} className={s.glyph} />
                  </span>
                )}
                {state === "focus" && <span className={s.focusMark}>?</span>}
              </button>
            );
          })}
        </div>
        {phase === "shutter" && <span className={s.flash} aria-hidden />}
        {phase === "intro" && (
          <div className={s.overlay} key={`i${si}`}>
            <span className={s.eyebrow}>
              Scene {si + 1} of {scenes.length}
            </span>
            <span className={s.big}>{scene.cells.filter(Boolean).length} things</span>
            <span className={s.sub}>{(scene.showMs / 1000).toFixed(1)} seconds to look</span>
          </div>
        )}
      </div>

      <div className={s.question} aria-live="polite">
        {asking ? (
          <span className={s.qText} key={`q${si}-${qi}`}>
            {(q.kind === "colour" || q.kind === "countShape") && q.shape && <Glyph shape={q.shape} colour={NEUTRAL} className={s.qGlyph} />}
            {(q.kind === "shape" || q.kind === "countColour") && q.colour && <span className={s.qSwatch} style={{ background: GLYPH_HEX[q.colour] }} />}
            {q.kind === "where" && q.shape && q.colour && <Glyph shape={q.shape} colour={GLYPH_HEX[q.colour]} className={s.qGlyph} />}
            {q.text}
          </span>
        ) : phase === "reveal" ? (
          <span className={s.qText} data-tone={sceneRight === scene.questions.length ? "good" : undefined}>
            {sceneRight === scene.questions.length ? `Perfect scene +${PERFECT_SCENE}` : "Here's how it looked"}
          </span>
        ) : (
          <span className={s.hint}>{phase === "show" ? "Shapes, colours, places" : phase === "over" ? `${replies.filter((r) => r.right).length} of ${replies.length} right` : " "}</span>
        )}
      </div>

      <div className={s.options} data-hidden={!asking || q.kind === "where" || undefined}>
        {(asking && q.kind !== "where" ? q.options : [0, 1, 2, 3].map(() => null)).map((c, k) => {
          const state = phase === "feedback" && c ? (k === q.answer ? "answer" : k === picked ? "wrong" : "dim") : undefined;
          return (
            <button
              key={`${si}-${qi}-${k}`}
              type="button"
              className={s.opt}
              data-state={state}
              data-testid="snapshot-option"
              data-index={k}
              disabled={phase !== "ask" || !c}
              onClick={() => reply(k)}
              aria-label={c ? choiceLabel(c) : undefined}
              tabIndex={c ? 0 : -1}
            >
              {c && <ChoiceFace c={c} />}
              {c && <span className={s.key}>{k + 1}</span>}
            </button>
          );
        })}
      </div>

      <div className={s.footer}>
        {phase === "feedback" && last?.right ? (
          <PointsLine points={last.points} parts={["100", `${last.speed} speed`]} multiplier={last.multiplier} />
        ) : phase === "feedback" && last ? (
          <span className={s.bad}>
            <MissSound />
            {picked === null ? "Out of time" : "Not quite"}
          </span>
        ) : asking && q.kind === "where" ? (
          <span className={s.hint}>Tap the spot</span>
        ) : null}
      </div>
    </div>
  );
}
