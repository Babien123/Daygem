"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { Bursts, useBursts } from "@/games/kit/Juice";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { isStore, MARBLES, middle, RATIO, seat } from "./bowls";
import { AI_STORE, aiMove, createSetup, isOver, legal, move, type MoveResult, pitsOf, scoreGame, type State, YOUR_STORE } from "./logic";
import { SOW_TIPS } from "./tips";
import s from "./Sow.module.css";

/** One marble's hop, the same as in the CSS. */
const HOP_MS = 380;

/** A marble keeps its colour the whole game, so you can follow it round the board. */
interface Marble {
  pit: number;
  /** Which place it has in the heap there. */
  k: number;
  hops: number;
  /** How long it waits before it jumps, when a whole heap leaves at once. */
  wait: number;
}

const lay = (pits: number[]): Marble[] => pits.flatMap((n, pit) => Array.from({ length: n }, (_, k) => ({ pit, k, hops: 0, wait: 0 })));

/** Moves marbles to a pit, one after the other. */
function send(all: Marble[], ids: number[], to: number, gap = 0): Marble[] {
  const next = all.slice();
  let k = all.filter((m, id) => m.pit === to && !ids.includes(id)).length;
  ids.forEach((id, n) => {
    next[id] = { pit: to, k: k++, hops: all[id]!.hops + 1, wait: n * gap };
  });
  return next;
}

const at = ([x, y]: readonly [number, number]) => ({ left: `${x}%`, top: `${y * RATIO}%` });

export function SowGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("sow");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [st, setSt] = useState<State>(setup.state);
  /** While seeds are being sown we show intermediate pit counts. */
  const [shown, setShown] = useState<number[] | null>(null);
  const [drop, setDrop] = useState<{ pit: number; n: number } | null>(null);
  const [captured, setCaptured] = useState<number[]>([]);
  /** The pit being emptied. */
  const [picked, setPicked] = useState<number | null>(null);
  const [marbles, setMarbles] = useState(() => lay(setup.state.pits));
  const [bursts, burst] = useBursts();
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
  const animate = (from: State, pit: number, r: MoveResult) => {
    setBusy(true);
    setPicked(pit);
    const pits = from.pits.slice();
    const later = (ms: number, run: () => void) => timers.current.push(window.setTimeout(run, ms));
    // Where every marble lies, kept up to date here as they are sent off.
    let now = marbles;
    const heap = (p: number) => now.map((_, id) => id).filter((id) => now[id]!.pit === p).sort((a, b) => now[b]!.k - now[a]!.k);
    const go = (ids: number[], to: number, gap = 0) => setMarbles((now = send(now, ids, to, gap)));
    const hand = heap(pit);
    const step = Math.max(80, Math.min(150, 1500 / r.path.length));
    r.path.forEach((p, k) => {
      later(60 + k * step, () => {
        pits[pit]!--;
        setShown(pits.slice());
        go([hand[k]!], p);
      });
      later(60 + k * step + HOP_MS, () => {
        pits[p]!++;
        setShown(pits.slice());
        setDrop({ pit: p, n: k });
        sfx.blip(Math.min(1, k / 12));
      });
    });
    let t = 60 + r.path.length * step + HOP_MS;
    later(t - HOP_MS, () => setPicked(null));
    const mine = from.turn === "you";
    const store = mine ? YOUR_STORE : AI_STORE;
    /** Whole pits go to a store in one stream. */
    const carry = (list: number[], to: number, n: number) => {
      const gap = Math.min(60, 420 / n);
      later(t, () => {
        for (const p of list) pits[p] = 0;
        setShown(pits.slice());
        go(list.flatMap(heap), to, gap);
      });
      later(t + HOP_MS + n * gap, () => {
        pits[to]! += n;
        setShown(pits.slice());
        setDrop({ pit: to, n: r.path.length });
      });
      return HOP_MS + n * gap;
    };
    if (r.capture) {
      const c = r.capture;
      t += 140;
      later(t, () => {
        setCaptured([c.from, c.opposite]);
        sfx.coin();
        setNote({ n: performance.now(), text: mine ? `Captured ${c.seeds}!` : `Computer captures ${c.seeds}` });
      });
      t += 160;
      t += carry([c.from, c.opposite], store, c.seeds);
      later(t, () => {
        const [x, y] = middle(store);
        burst({ x, y: y * RATIO, tone: mine ? "great" : "bad", sparks: 12, spread: 80, label: `+${c.seeds}` });
      });
      t += 160;
    }
    if (r.sweep && (r.sweep.you || r.sweep.ai)) {
      later(t, () => setNote({ n: performance.now(), text: "One side is empty. Leftovers go home" }));
      t += Math.max(r.sweep.you ? carry(pitsOf("you"), YOUR_STORE, r.sweep.you) : 0, r.sweep.ai ? carry(pitsOf("ai"), AI_STORE, r.sweep.ai) : 0) + 200;
    }
    later(t + 60, () => {
      setCaptured([]);
      setShown(null);
      setDrop(null);
      setSt(r.state);
      setBusy(false);
      if (r.extra && !isOver(r.state)) {
        if (mine) {
          sfx.correct(2);
          const [x, y] = middle(YOUR_STORE);
          burst({ x, y: y * RATIO, tone: "good", sparks: 10, spread: 70 });
        }
        setNote({ n: performance.now(), text: mine ? "Into your store. Go again" : "Computer goes again" });
      }
    });
  };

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
      style={at(middle(i))}
      data-pit={i}
      data-row={i < 6 ? "you" : "ai"}
      data-legal={yours.includes(i) || undefined}
      data-drop={drop?.pit === i ? drop.n % 2 : undefined}
      data-captured={captured.includes(i) || undefined}
      data-picked={picked === i || undefined}
      data-home={yours.includes(i) && homeRun(i) ? true : undefined}
      disabled={!yours.includes(i)}
      onClick={() => pick(i)}
      aria-label={`${i < 6 ? "Your" : "Computer's"} pit with ${pits[i]} seeds`}
    >
      <span className={s.bowl} />
      <span className={s.wave} />
      <b className={s.count}>{pits[i]}</b>
    </button>
  );
  const storeEl = (i: number) => (
    <div className={s.store} style={at(middle(i))} data-side={i === AI_STORE ? "ai" : "you"} data-drop={drop?.pit === i ? drop.n % 2 : undefined} role="img" aria-label={`${i === AI_STORE ? "Computer's" : "Your"} store: ${pits[i]}`}>
      <span className={s.wave} />
      <b className={s.storeCount}>{pits[i]}</b>
    </div>
  );

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={SOW_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={moves} label="Moves" prompt={<DuelPrompt over={done} result={outcome.result} turn={st.turn} />} score={done ? outcome.points : 0} />
      <DuelTally
        you={pits[YOUR_STORE]}
        ai={pits[AI_STORE]}
        turn={turn}
        youMark={<span className={`${d.mark} ${d.markYou}`} />}
        aiMark={<span className={`${d.mark} ${d.markAi}`} />}
        bar={pits[YOUR_STORE]! + pits[AI_STORE]! ? pits[YOUR_STORE]! / (pits[YOUR_STORE]! + pits[AI_STORE]!) : 0.5}
      />
      <div className={d.boardWrap}>
        <div className={s.board} data-testid="sow-board" data-turn={busy ? "busy" : turn}>
          <svg viewBox="0 0 100 70" preserveAspectRatio="none" className={s.grain} aria-hidden>
            <path d="M0 6c22-3 40 3 62 0s28-3 38-1M0 13c30 3 44-3 70 0s22 1 30-1M0 26c18-2 30 2 50 0s36 2 50 0M0 31c24 3 52-2 100 1M0 41c30-3 60 3 100 0M0 45c20 2 46-2 64 0s26 1 36-1M0 59c26-3 48 3 70 0s22-1 30 1M0 65c30 2 50-2 100 0" />
          </svg>
          <div className={s.field}>
            {[1, 2, 3, 4, 5].flatMap((c) =>
              [1, -1].map((way) => (
                <svg key={`${c}${way}`} viewBox="0 0 24 24" className={s.way} style={at([50 + (c - 3) * 15.6, way > 0 ? 100 / RATIO - 7.6 : 7.6])} aria-hidden>
                  <path d={way > 0 ? "M8 4l8 8-8 8" : "M16 4l-8 8 8 8"} />
                </svg>
              )),
            )}
            {storeEl(AI_STORE)}
            {storeEl(YOUR_STORE)}
            {[12, 11, 10, 9, 8, 7, 0, 1, 2, 3, 4, 5].map(pitEl)}
            <div className={s.marbles} aria-hidden>
              {marbles.map((m, id) => {
                const [cx, cy] = middle(m.pit);
                const p = seat(m.pit, m.k);
                return (
                  <span
                    key={id}
                    className={s.marble}
                    data-hop={m.hops ? m.hops % 2 : undefined}
                    style={{ ...paint(MARBLES[(id * 5 + (id >> 2)) % MARBLES.length]!), "--k": id, "--x": cx + p.x, "--y": cy + p.y, "--wait": `${m.wait}ms`, "--high": isStore(m.pit) ? 17 : 13, zIndex: p.layer } as CSSProperties}
                  >
                    <i />
                  </span>
                );
              })}
            </div>
            <Bursts bursts={bursts} />
          </div>
        </div>
        <div className={s.toast}>
          <DuelToast note={note} />
        </div>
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
