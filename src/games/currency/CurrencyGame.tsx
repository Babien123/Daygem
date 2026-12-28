"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { type Answer, createRounds, ROUND_MS, ROUNDS, scoreAnswer } from "./logic";
import { Coin, Note, Spare, Stacks } from "./Money";
import s from "./Currency.module.css";

const REGION: Record<string, string> = { europe: "Europe", asia: "Asia", africa: "Africa", americas: "The Americas", oceania: "Oceania", mideast: "Middle East & N. Africa" };
/** What the note is worth: harder rounds are asked on bigger notes. */
const WORTH = { 1: "10", 2: "50", 3: "100" };
/** Where the coins fly when an answer is right: across (percent of the board) and up. */
const FLIGHT = [[-38, 30], [-27, 42], [-16, 36], [-7, 47], [4, 40], [13, 46], [23, 34], [32, 41], [41, 28]] as const;

export function CurrencyGame({ seed, onFinish }: GameViewProps) {
  const rounds = useMemo(() => createRounds(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"ask" | "reveal">("ask");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const answersRef = useRef<Answer[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const shownAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts();
  const r = rounds[index]!;

  const pick = useCallback(
    (name: string | null) => {
      if (phase !== "ask") return;
      const a = scoreAnswer(r, name, performance.now() - shownAt.current, streakOf(answersRef.current, (x) => x.right));
      answersRef.current = [...answersRef.current, a];
      setAnswers(answersRef.current);
      setPhase("reveal");
      if (a.right) burst({ x: 50, y: 40, tone: "great", sparks: 16, spread: 150 });
    },
    [phase, r, burst],
  );
  // The round timer must call the latest pick (see Capitals): a stale one would see the old phase.
  const pickRef = useRef(pick);
  pickRef.current = pick;

  useEffect(() => {
    if (index === 0) gameStart.current = performance.now();
    shownAt.current = performance.now();
    const id = window.setTimeout(() => pickRef.current(null), ROUND_MS);
    return () => window.clearTimeout(id);
  }, [index]);

  const next = useCallback(() => {
    if (index + 1 < ROUNDS) {
      setPhase("ask");
      setIndex(index + 1);
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = answersRef.current;
    onFinish({ score: sumPoints(all), rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })), durationMs: Math.round(performance.now() - gameStart.current) });
  }, [index, onFinish]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const id = window.setTimeout(next, answersRef.current[index]?.right ? 1400 : 2600);
    return () => window.clearTimeout(id);
  }, [phase, next, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = Number(e.key);
      if (phase === "ask" && k >= 1 && k <= 4) pick(r.options[k - 1]!);
      if (phase === "reveal" && e.key === "Enter") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, pick, next, r]);

  const a = phase === "reveal" ? answers[index] : undefined;
  const e = r.entry;
  const trapped = a && !a.right && a.picked && a.picked === e.trap;
  let note = "";
  if (a) {
    if (r.reverse) note = a.right ? `Only ${e.country} uses the ${e.name.toLowerCase()}.` : `The ${e.name.toLowerCase()} is ${e.country}'s money.`;
    else if (a.right) note = `${e.full} · ${e.code}`;
    else if (trapped && e.family === "euro") note = `Tempting, but ${e.country} pays in euros.`;
    else if (trapped) note = `Not the ${a.picked!.toLowerCase()}. ${e.country} uses the ${e.full} · ${e.code}`;
    else note = e.family === "euro" ? `${e.country} pays in euros · EUR` : `${e.country} uses the ${e.full} · ${e.code}`;
  }
  const state = a ? (a.right ? "right" : "wrong") : "ask";
  const streak = streakOf(answers, (x) => x.right);
  const earned = answers.filter((x) => x.right).length;
  const last = rounds[index - 1]?.entry.region ?? "oceania";

  return (
    <div className={s.game} ref={rootRef}>
      <GameHud
        round={index + 1}
        rounds={ROUNDS}
        prompt={
          phase === "ask" ? (
            r.reverse ? "Which country uses it?" : "What do they pay with?"
          ) : a?.right ? (
            <PointsLine points={a.points} parts={["100 right", `${a.speed} speed`]} multiplier={a.multiplier} />
          ) : (
            <Miss>
              {a?.picked ? "Wrong" : "Time's up"} · {r.answer}
            </Miss>
          )
        }
        score={sumPoints(answers)}
        timer={phase === "ask" ? { key: `t${index}`, ms: ROUND_MS } : null}
      />

      <div className={k.duo}>
        <div className={`${k.stage} ${s.board}`} data-state={state} data-correct={a ? a.right : undefined} data-reverse={r.reverse || undefined} data-testid="currency-card" data-answer={r.answer}>
          <span className={s.glow} aria-hidden />
          <Stacks className={s.stack} coins={earned} from={0} />
          <Stacks className={s.stack} side="right" coins={earned} from={6} />
          <div className={s.head}>
            <span className={s.level}>
              {r.reverse ? "Flipped round" : REGION[e.region]}
              <span className={s.tier} role="img" aria-label={`Difficulty ${r.tier} of 3`}>
                {[1, 2, 3].map((t) => (
                  <svg key={t} viewBox="-10 -10 20 20" data-on={t <= r.tier || undefined} aria-hidden>
                    <path d="M0-9L2.6-3.4L8.6-2.8L4.1 1.4L5.4 7.4L0 4.3L-5.4 7.4L-4.1 1.4L-8.6-2.8L-2.6-3.4Z" />
                  </svg>
                ))}
              </span>
            </span>
          </div>
          <div className={s.money} key={`n${index}`}>
            <Spare className={s.spare} region={last === e.region ? "oceania" : last} />
            <div className={s.deal}>
              <div className={s.float}>
                {r.reverse ? <Coin name={e.name} code={a && e.code} right={a?.right} /> : <Note region={e.region} country={e.country} worth={WORTH[r.tier]} code={a && e.code} right={a?.right} />}
              </div>
            </div>
          </div>
          {a?.right && FLIGHT.map(([x, y], i) => <span key={`${index}-${i}`} className={s.pop} style={{ ["--x" as string]: x, ["--y" as string]: y, ["--i" as string]: i }} aria-hidden />)}
          {a && <p className={s.fact}>{note}</p>}
          <span key={`p${index}${phase}`} className={`${k.tile} ${s.plate}`} data-tone={a ? (a.right ? "good" : "near") : undefined} style={{ ["--len" as string]: a ? r.answer.length : 1 }}>
            {a ? r.answer : "?"}
          </span>
          <Bursts bursts={bursts} />
        </div>

        <div className={s.side}>
          <div className={s.options} key={`o${index}`}>
            {r.options.map((o, i) => {
              const st = phase === "ask" ? "idle" : o === r.answer ? "answer" : o === a?.picked ? "picked" : "dim";
              return (
                <button key={o} type="button" className={`${k.option} ${s.opt}`} data-state={st} onClick={() => pick(o)} disabled={phase !== "ask"} style={{ ["--i" as string]: i }}>
                  <span className={k.keycap}>{i + 1}</span>
                  {o}
                </button>
              );
            })}
          </div>
          <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
          <p className={`${k.hint} ${s.hint}`}>{r.reverse ? "Flipped round: name the only country that uses this currency." : "Careful: not every EU country uses the euro, and some non-EU ones do."}</p>
        </div>
      </div>
    </div>
  );
}
