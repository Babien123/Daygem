"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { AI_STORE, aiMove, createSetup, isOver, legal, move, type MoveResult, scoreGame, type State, YOUR_STORE } from "./logic";
import { SOW_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Sow.module.css";

const GEMS = ["#a497ff", "#5fc3a8", "#e990b6", "#f0c866", "#72b0f5", "#f2efe6", "#ef8a6b"];

/** Pebbles laid out on a sunflower spiral so a pit looks naturally filled. */
function Seeds({ n, pit }: { n: number; pit: number }) {
  if (pit === 6 || pit === 13) {
    // Stores fill up as a neat pile, from the bottom (yours) or the top (the computer's).
    const shown = Math.min(n, 36);
    return (
      <span className={s.seeds} aria-hidden>
        {Array.from({ length: shown }, (_, k) => {
          const row = Math.floor(k / 3);
          const x = 22 + (k % 3) * 28 + (row % 2) * 6;
          const y = pit === 6 ? 92 - row * 7.2 : 8 + row * 7.2;
          return <i key={k} style={{ left: `${x}%`, top: `${y}%`, background: GEMS[(k * 5 + pit) % GEMS.length] }} />;
        })}
      </span>
    );
  }
  const shown = Math.min(n, 18);
  return (
    <span className={s.seeds} aria-hidden>
      {Array.from({ length: shown }, (_, k) => {
        const r = Math.sqrt(k + 0.4) * (shown > 10 ? 10.5 : 12.5);
        const a = k * 2.39996 + pit;
        return <i key={k} style={{ left: `${50 + Math.cos(a) * r}%`, top: `${50 + Math.sin(a) * r}%`, background: GEMS[(k * 3 + pit) % GEMS.length] }} />;
      })}
    </span>
  );
}

export function SowGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("sow");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>(setup.state);
  /** While seeds are being sown we show intermediate pit counts. */
  const [shown, setShown] = useState<number[] | null>(null);
  const [drop, setDrop] = useState<{ pit: number; n: number } | null>(null);
  const [captured, setCaptured] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ n: number; text: string } | null>(null);
  const [moves, setMoves] = useState(0);
  const start = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    start.current = performance.now();
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);

  const over = isOver(st);
  const outcome = scoreGame(st);
  useDuelEndSound(over && !busy ? outcome.result : null);

  /** Play the sowing out seed by seed, then commit the result. */
  const animate = useCallback((from: State, pit: number, r: MoveResult) => {
    setBusy(true);
    const pits = from.pits.slice();
    pits[pit] = 0;
    setShown(pits.slice());
    const step = Math.max(70, Math.min(150, 1500 / r.path.length));
    let t = 120;
    r.path.forEach((p, k) => {
      timers.current.push(
        window.setTimeout(() => {
          pits[p]!++;
          setShown(pits.slice());
          setDrop({ pit: p, n: k });
          sfx.blip(Math.min(1, k / 12));
        }, t),
      );
      t += step;
    });
    if (r.capture) {
      const c = r.capture;
      t += 200;
      timers.current.push(
        window.setTimeout(() => {
          setCaptured([c.from, c.opposite]);
          sfx.coin();
          setNote({ n: performance.now(), text: from.turn === "you" ? `Captured ${c.seeds}!` : `Computer captures ${c.seeds}` });
        }, t),
      );
      t += 520;
    }
    timers.current.push(
      window.setTimeout(() => {
        setCaptured([]);
        setShown(null);
        setDrop(null);
        setSt(r.state);
        setBusy(false);
        if (r.extra && !isOver(r.state)) {
          if (from.turn === "you") sfx.correct(2);
          setNote({ n: performance.now(), text: from.turn === "you" ? "Into your store. Go again" : "Computer goes again" });
        }
        if (r.sweep && (r.sweep.you || r.sweep.ai)) setNote({ n: performance.now(), text: "One side is empty. Leftovers go home" });
      }, t + 60),
    );
  }, []);

  const pick = (pit: number) => {
    if (busy || over || st.turn !== "you" || !st.pits[pit]) return;
    sfx.select();
    setMoves((m) => m + 1);
    animate(st, pit, move(st, pit));
  };

  useAiTurn(st.turn === "ai" && !over && !busy, () => {
    const m = aiMove(st, setup.seed);
    animate(st, m, move(st, m));
  }, 700, st);

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const pits = shown ?? st.pits;
  const yours = !busy && !over && st.turn === "you" ? legal(st) : [];
  const done = over && !busy;
  const turn = done ? "over" : st.turn;
  // A pit "lands home" when its seeds exactly reach your store.
  const homeRun = (i: number) => st.pits[i] === YOUR_STORE - i;

  const pitEl = (i: number) => (
    <button
      key={i}
      type="button"
      className={s.pit}
      data-pit={i}
      data-legal={yours.includes(i) || undefined}
      data-drop={drop?.pit === i ? drop.n % 2 : undefined}
      data-captured={captured.includes(i) || undefined}
      data-home={yours.includes(i) && homeRun(i) ? true : undefined}
      disabled={!yours.includes(i)}
      onClick={() => pick(i)}
      aria-label={`${i < 6 ? "Your" : "Computer's"} pit with ${pits[i]} seeds`}
    >
      <Seeds n={pits[i]!} pit={i} />
      <b className={s.count}>{pits[i]}</b>
    </button>
  );

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={SOW_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={done} result={outcome.result} turn={st.turn} />} score={done ? outcome.points : 0} timer={null} />
      <DuelTally you={pits[YOUR_STORE]} ai={pits[AI_STORE]} turn={turn} bar={pits[YOUR_STORE]! + pits[AI_STORE]! ? pits[YOUR_STORE]! / (pits[YOUR_STORE]! + pits[AI_STORE]!) : 0.5} />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="sow-board" data-turn={busy ? "busy" : turn}>
          <div className={s.store} data-side="ai" data-drop={drop?.pit === AI_STORE ? drop.n % 2 : undefined} aria-label={`Computer's store: ${pits[AI_STORE]}`}>
            <Seeds n={pits[AI_STORE]!} pit={13} />
            <b className={s.storeCount}>{pits[AI_STORE]}</b>
          </div>
          <div className={s.rows}>
            <div className={s.row} data-row="ai">{[12, 11, 10, 9, 8, 7].map(pitEl)}</div>
            <div className={s.row} data-row="you">{[0, 1, 2, 3, 4, 5].map(pitEl)}</div>
          </div>
          <div className={s.store} data-side="you" data-drop={drop?.pit === YOUR_STORE ? drop.n % 2 : undefined} aria-label={`Your store: ${pits[YOUR_STORE]}`}>
            <Seeds n={pits[YOUR_STORE]!} pit={6} />
            <b className={s.storeCount}>{pits[YOUR_STORE]}</b>
          </div>
        </div>
        <DuelToast note={note} />
        <DuelBanner result={done ? outcome.result : null} sub={done ? `${outcome.you} – ${outcome.ai}` : undefined} />
      </div>
      <DuelFooter
        over={done}
        onFinish={finish}
        hint="Glowing pits land exactly in your store: a free extra turn."
        summary={outcome.result === "win" ? `600 for the win + ${outcome.points - 600} for a ${outcome.you - outcome.ai}-seed margin` : outcome.result === "draw" ? "400 for a draw" : `8 per seed in your store (${outcome.you})`}
      />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
