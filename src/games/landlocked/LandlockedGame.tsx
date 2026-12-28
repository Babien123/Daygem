"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ATLAS_BY_NAME, fitBox, WORLD } from "@/games/kit/atlas";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { Lifted, MapBoard } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import { Miss } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { comboLevel, sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, continentOf, createDeck, GAME_MS, labelOf, PENALTY_MS, scoreCall } from "./logic";
import s from "./Landlocked.module.css";

const SHAPES = new Map(WORLD.countries.map((c) => [c.name, c.d]));

export function LandlockedGame({ seed, onFinish }: GameViewProps) {
  const deck = useMemo(() => createDeck(seed), [seed]);
  const [pos, setPos] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [frozen, setFrozen] = useState(false);
  const [bursts, burst] = useBursts();
  const answersRef = useRef<Answer[]>([]);
  const shownAt = useRef(0);
  const done = useRef(false);
  const frozenRef = useRef(false);
  const card = deck[pos % deck.length]!;

  useEffect(() => {
    shownAt.current = performance.now();
    const id = window.setTimeout(() => {
      if (done.current) return;
      done.current = true;
      const all = answersRef.current;
      onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: GAME_MS });
    }, GAME_MS);
    return () => window.clearTimeout(id);
  }, [onFinish]);

  const call = useCallback(
    (landlocked: boolean) => {
      if (done.current || frozenRef.current) return;
      const now = performance.now();
      const a = scoreCall(card, landlocked, now - shownAt.current, streakOf(answersRef.current, (x) => x.correct));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      if (a.correct) {
        burst({ x: 50, y: 30, tone: a.multiplier >= 1.5 ? "great" : "good", label: `+${a.points}`, sparks: 12, spread: 84 });
        sfx.correct(comboLevel(a.multiplier));
        shownAt.current = now;
        setPos((p) => p + 1);
      } else {
        sfx.wrong();
        if (streakOf(answersRef.current.slice(0, -1), (x) => x.correct) >= 2) burst({ x: 50, y: 22, tone: "bad", label: "Combo lost", sparks: 0 });
        frozenRef.current = true;
        setFrozen(true);
        // Show the country on the map for a beat, then move on.
        window.setTimeout(() => {
          frozenRef.current = false;
          setFrozen(false);
          shownAt.current = performance.now();
          setPos((p) => p + 1);
        }, PENALTY_MS);
      }
    },
    [card, burst],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft" || e.key === "1") call(false);
      if (e.key === "ArrowRight" || e.key === "2") call(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [call]);

  const streak = streakOf(answers, (x) => x.correct);
  const right = answers.filter((a) => a.correct).length;
  const box = ATLAS_BY_NAME.get(card.name)?.box ?? [0, 0, WORLD.width, WORLD.height];

  return (
    <div className={m.game}>
      <GameHud
        round={right}
        label="Right"
        prompt={
          frozen ? (
            <Miss silent>{labelOf(card.name)} {card.landlocked ? "is landlocked" : "has a coast"}</Miss>
          ) : streak >= 2 ? (
            <span key={streak} className={s.streak}>{streak} in a row · <b>×{comboMultiplier(streak).toFixed(1)}</b></span>
          ) : (
            <>Has it got a <b className={s.sea}>coast</b>?</>
          )
        }
        score={sumPoints(answers)}
        timer={{ key: "run", ms: GAME_MS }}
      />

      <div className={k.wings}>
        <MapBoard
          sea="ice"
          land="amber"
          countries={frozen}
          ms={0}
          view={(aspect) => fitBox([[box[0], box[1]], [box[2], box[3]]], aspect, 0.8, 56)}
          className={s.board}
          data-frozen={frozen || undefined}
          over={
            <>
              {!frozen && (
                <div className={s.island} key={pos} data-testid="landlocked-card" data-answer={card.landlocked ? "landlocked" : "coast"}>
                  <Island />
                  <span className={s.cont}>{continentOf(card.name)}</span>
                  <b className={s.name}>{labelOf(card.name)}</b>
                </div>
              )}
              <Bursts bursts={bursts} />
            </>
          }
        >
          {(u) => frozen && <Lifted d={SHAPES.get(card.name) ?? ""} u={u} hue={card.landlocked ? "ruby" : "blue"} lift={7} />}
        </MapBoard>

        {[false, true].map((ll) => (
          <button
            key={String(ll)}
            type="button"
            className={`${k.option} ${s.opt}`}
            data-kind={ll ? "land" : "coast"}
            data-state={frozen ? (ll === card.landlocked ? "answer" : "picked") : "idle"}
            onPointerDown={(e) => {
              e.preventDefault();
              call(ll);
            }}
            onClick={(e) => e.detail === 0 && call(ll)}
          >
            <span className={k.keycap}>{ll ? "→" : "←"}</span>
            {ll ? <Padlock /> : <Wave />}
            {ll ? "Landlocked" : "Coast"}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The island on the cover: shallow water, a beach, and ground in two steps. The same for every country, so it gives nothing away. */
function Island() {
  const outer = "M200 8C262 6 304 30 340 60C382 74 396 116 388 156C394 204 366 236 328 252C296 286 246 294 200 291C150 295 100 284 70 250C28 232 6 198 12 152C4 108 24 72 64 58C98 26 142 8 200 8Z";
  const inner = "M202 42C250 38 286 58 312 80C346 94 356 124 350 154C354 190 332 216 300 226C274 250 240 258 202 256C160 259 122 250 98 224C62 212 46 186 52 152C44 118 62 90 96 80C124 54 160 42 202 42Z";
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id="island-beach" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#f0a848" stopOpacity="0" />
          <stop offset="1" stopColor="#f0a848" stopOpacity="0.8" />
        </linearGradient>
        <linearGradient id="island-ground" x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0" stopColor="#f29a4e" />
          <stop offset="1" stopColor="#c45f22" />
        </linearGradient>
        <pattern id="island-stripes" width="34" height="34" patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <rect width="12" height="34" fill="#ffd9a0" opacity="0.14" />
        </pattern>
      </defs>
      <path d={outer} className={s.shallow} />
      <path d={outer} className={s.beachSide} transform="translate(0 9)" />
      <path d={outer} fill="#ffe2a4" />
      <path d={outer} fill="url(#island-beach)" className={s.beach} />
      <path d={inner} className={s.groundSide} transform="translate(0 8)" />
      <path d={inner} fill="url(#island-ground)" className={s.ground} />
      <path d={inner} fill="url(#island-stripes)" />
    </svg>
  );
}

function Padlock() {
  return (
    <svg viewBox="0 0 48 48" className={s.icon} aria-hidden>
      <path d="M15 22V15a9 9 0 0 1 18 0v7" fill="none" stroke="#e8eef6" strokeWidth="5.5" strokeLinecap="round" />
      <rect x="8" y="22" width="32" height="24" rx="6.5" fill="#8a4608" />
      <rect x="8" y="20" width="32" height="23" rx="6.5" fill="#ffc83e" />
      <path d="M9.5 27a6 6 0 0 1 6-5.5h17a6 6 0 0 1 6 5.5" fill="none" stroke="#fff0b4" strokeWidth="2" strokeLinecap="round" />
      <path d="M24 28.2a3.4 3.4 0 0 1 1.7 6.3v3.9h-3.4v-3.9a3.4 3.4 0 0 1 1.7-6.3Z" fill="#6a3004" />
    </svg>
  );
}

function Wave() {
  return (
    <svg viewBox="0 0 48 48" className={s.icon} aria-hidden>
      <path d="M2 34C8 12 25 5 39 12c-8 0-12 5-11 11 1 5 6 8 18 8v11H2Z" fill="#dff5ff" />
      <path d="M2 37c6 0 6-4 11-4s6 4 11 4 6-4 11-4 6 4 11 4v9H2Z" fill="#5cc8ff" />
      <path d="M2 43c6 0 6-3.4 11-3.4s6 3.4 11 3.4 6-3.4 11-3.4 6 3.4 11 3.4v3H2Z" fill="#1c74d8" />
    </svg>
  );
}
