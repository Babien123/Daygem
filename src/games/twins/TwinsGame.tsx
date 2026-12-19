"use client";

import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { ComboChip, FloatText, Sparks } from "@/games/kit/ReactionFx";
import { compactRounds } from "@/games/kit/reaction-kit";
import { comboMultiplier, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { type Call, createFlips, FLIPS, INKS, scoreCall } from "./logic";
import { SymbolArt } from "./SymbolArt";
import s from "./Twins.module.css";

const LEAD_MS = 900;

export function TwinsGame({ seed, onFinish }: GameViewProps) {
  const flips = useMemo(() => createFlips(seed), [seed]);
  const [k, setK] = useState(-1);
  const kRef = useRef(-1);
  const [calls, setCalls] = useState<Call[]>([]);
  const callsRef = useRef<Call[]>([]);
  const tapped = useRef(-1);
  const [result, setResult] = useState<{ n: number; flip: number; call: Call } | null>(null);
  const resN = useRef(0);
  const streak = useRef(0);
  const flipAt = useRef(0);
  const [over, setOver] = useState(false);
  const overRef = useRef(false);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const record = (c: Call, flip: number) => {
    callsRef.current = [...callsRef.current, c];
    setCalls(callsRef.current);
    setResult({ n: ++resN.current, flip, call: c });
  };
  const recordRef = useRef(record);
  recordRef.current = record;

  // The flip clock: every card pair lasts its own duration. Timers chain, so speed is time-based.
  useEffect(() => {
    scrollGameIntoView(rootRef.current);
    gameStart.current = performance.now();
    let id = 0;
    const advance = () => {
      const prev = kRef.current;
      // A twin that went by untapped.
      if (prev >= 0 && flips[prev]!.match && tapped.current !== prev) {
        streak.current = 0;
        recordRef.current(scoreCall("miss", 0, 0), prev);
        sfx.wrong();
      }
      const next = prev + 1;
      if (next >= FLIPS) {
        overRef.current = true;
        setOver(true);
        sfx.timeUp();
        return;
      }
      kRef.current = next;
      setK(next);
      flipAt.current = performance.now();
      sfx.flip();
      id = window.setTimeout(advance, flips[next]!.durMs);
    };
    id = window.setTimeout(advance, LEAD_MS);
    return () => window.clearTimeout(id);
  }, [flips]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = callsRef.current;
      onFinish({ score: Math.max(0, sumPoints(all)), rounds: compactRounds(all), durationMs: Math.round(performance.now() - gameStart.current) });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const slam = useCallback(() => {
    const cur = kRef.current;
    if (overRef.current || cur < 0 || tapped.current === cur) return;
    tapped.current = cur;
    const f = flips[cur]!;
    if (f.match) {
      const c = scoreCall("hit", performance.now() - flipAt.current, streak.current);
      streak.current += 1;
      record(c, cur);
      sfx.correct(Math.min(5, streak.current - 1));
    } else {
      streak.current = 0;
      record(scoreCall("false", 0, 0), cur);
      sfx.wrong();
    }
  }, [flips]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key !== " " && e.key !== "Enter") return;
      e.preventDefault();
      if (!e.repeat) slam();
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [slam]);

  const f = k >= 0 ? flips[k] : undefined;
  const st = streak.current;
  const twins = calls.filter((c) => c.kind === "hit").length;
  const res = result && result.flip === k ? result : result && result.call.kind === "miss" && result.flip === k - 1 ? result : null;
  const hitNow = res?.call.kind === "hit";

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={Math.max(1, k + 1)}
        rounds={FLIPS}
        label="Flip"
        prompt={<ComboChip streak={st} multiplier={comboMultiplier(st)} />}
        score={Math.max(0, sumPoints(calls))}
        timer={null}
      />
      <button
        type="button"
        className={s.arena}
        data-testid="twins-arena"
        data-flip={k}
        data-match={f ? String(f.match) : undefined}
        data-result={res?.call.kind}
        data-over={over || undefined}
        aria-label="Slam when the two cards match"
        onPointerDown={(e) => {
          e.preventDefault();
          slam();
        }}
      >
        <span className={s.cards}>
          {(["left", "right"] as const).map((side) => (
            <span key={side} className={s.card} data-side={side} data-hit={hitNow || undefined}>
              {f ? (
                <span key={k} className={s.face}>
                  <SymbolArt sym={f[side]} />
                </span>
              ) : (
                <span className={s.back} />
              )}
            </span>
          ))}
          {hitNow && f && <span key={`eq${res!.n}`} className={s.equals} style={{ color: INKS[f.left.ink] }}>=</span>}
        </span>
        <span className={s.flipBar} aria-hidden>
          {f && !over && <span key={k} className={s.flipFill} style={{ animationDuration: `${f.durMs}ms` }} />}
        </span>
        {res && (
          <Fragment key={`fx${res.n}`}>
            {res.call.kind === "hit" && <Sparks x={50} y={45} color={(f && INKS[f.left.ink]) ?? "#fff"} count={16} spread={110} />}
            <FloatText
              x={50}
              y={14}
              text={res.call.kind === "hit" ? `+${res.call.points} · ${Math.round(res.call.ms)} ms` : res.call.kind === "false" ? "not twins · −30" : "missed a twin"}
              tone={res.call.kind === "hit" ? "good" : "bad"}
            />
          </Fragment>
        )}
        {k < 0 && <span className={s.ready}>Get ready…</span>}
        {over && (
          <span className={s.banner}>
            {twins} twins
            <small>{calls.filter((c) => c.kind === "false").length} false taps · {calls.filter((c) => c.kind === "miss").length} missed</small>
          </span>
        )}
      </button>
      <p className={s.hint}>
        Same shape <b>and</b> same colour? Slam the cards<span className={s.keyHint}> or press Space</span>.
      </p>
    </div>
  );
}
