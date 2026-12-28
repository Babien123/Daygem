"use client";

import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { paint } from "@/components/play/palette";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { Who } from "@/games/kit/DuelPieces";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { Hit, Hull, Miss, Ship as Boat, Waves } from "./Fleet";
import { allSunk, createSetup, FLEET_CELLS, haloOf, isSunk, N, scoreGame, type Ship, shipAt, xy } from "./logic";
import { SALVO_TIPS } from "./tips";
import s from "./Salvo.module.css";

/** The shell is in the air this long; the blast in the CSS starts when it comes down. */
const FLIGHT_MS = 280;

/** A ship where it lies, over the squares it covers. */
function Afloat({ ship, side }: { ship: Ship; side: Who }) {
  const [x, y] = xy(Math.min(...ship.cells));
  return (
    <span className={s.ship} data-side={side} data-vertical={ship.vertical || undefined} style={{ gridColumn: `${x + 1} / span ${ship.vertical ? 1 : ship.size}`, gridRow: `${y + 1} / span ${ship.vertical ? ship.size : 1}` }}>
      <svg viewBox={`0 0 ${ship.size * 40} 40`} aria-hidden>
        <Hull size={ship.size} side={side} />
      </svg>
    </span>
  );
}

/** Which way the shell comes from: your guns stand below the board, the computer's above. */
const flight = (i: number, side: Who) => {
  const [x, y] = xy(i);
  return { "--from-x": `${(3.5 - x) * 160}%`, "--from-y": `${side === "you" ? (9 - y) * 290 : (y + 2) * -170}%` } as CSSProperties;
};

export function SalvoGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("salvo");
  const setup = useMemo(() => createSetup(seed), [seed]);
  const [mine, setMine] = useState<number[]>([]);
  const [theirs, setTheirs] = useState(0);
  const [turn, setTurn] = useState<"you" | "ai">("you");
  const [note, setNote] = useState<{ n: number; text: string } | null>(null);
  const [lastAi, setLastAi] = useState<number | null>(null);
  const start = useRef(0);
  const finished = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => {
    start.current = performance.now();
    const t = timers.current;
    return () => t.forEach((id) => window.clearTimeout(id));
  }, []);
  /** What is heard and said when the shell comes down. */
  const onImpact = (run: () => void) => timers.current.push(window.setTimeout(run, FLIGHT_MS));

  const shots = useMemo(() => new Set(mine), [mine]);
  const aiShots = useMemo(() => new Set(setup.aiPlan.slice(0, theirs)), [setup, theirs]);
  const youDone = allSunk(setup.aiFleet, shots);
  const aiDone = theirs >= setup.aiPlan.length;
  const over = youDone || aiDone;
  const hits = mine.filter((i) => shipAt(setup.aiFleet, i)).length;
  const outcome = scoreGame(mine.length, hits, setup.aiPlan.length, youDone);
  useDuelEndSound(over ? outcome.result : null);

  const sunkEnemy = setup.aiFleet.filter((sh) => isSunk(sh, shots));
  const clear = useMemo(() => new Set(sunkEnemy.flatMap(haloOf)), [sunkEnemy]);
  const sunkMine = setup.yourFleet.filter((sh) => isSunk(sh, aiShots));

  const fire = (i: number) => {
    if (turn !== "you" || over || shots.has(i)) return;
    const ship = shipAt(setup.aiFleet, i);
    const next = new Set(shots).add(i);
    setMine((m) => [...m, i]);
    sfx.whoosh();
    onImpact(() => {
      if (!ship) return sfx.pop();
      if (!isSunk(ship, next)) return sfx.hit(2);
      sfx.solved();
      setNote({ n: performance.now(), text: `${ship.name} sunk!` });
    });
    if (!allSunk(setup.aiFleet, next)) setTurn("ai");
  };

  const aiFire = useCallback(() => {
    const i = setup.aiPlan[theirs]!;
    setTheirs((t) => t + 1);
    setLastAi(i);
    const ship = shipAt(setup.yourFleet, i);
    const next = new Set(setup.aiPlan.slice(0, theirs + 1));
    onImpact(() => {
      if (!ship) return;
      sfx.thud();
      if (isSunk(ship, next)) setNote({ n: performance.now(), text: `Your ${ship.name.toLowerCase()} is sunk` });
    });
    setTurn("you");
  }, [setup, theirs]);

  useAiTurn(turn === "ai" && !over, aiFire, 800);

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const aiHits = setup.aiPlan.slice(0, theirs).filter((i) => shipAt(setup.yourFleet, i)).length;

  return (
    <div className={`${d.game} ${s.game}`}>
      {tips && <FirstTimeTips tips={SALVO_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={mine.length} label="Shots" prompt={<DuelPrompt over={over} result={outcome.result} turn={turn} text={over ? undefined : "Fire on the enemy waters"} />} score={over ? outcome.points : 0} />
      <DuelTally you={`${hits}/${FLEET_CELLS}`} ai={`${aiHits}/${FLEET_CELLS}`} youLabel="Your hits" aiLabel="Its hits" youMark={<span className={`${d.mark} ${d.markYou}`} />} aiMark={<span className={`${d.mark} ${d.markAi}`} />} turn={over ? "over" : turn} bar={hits + aiHits ? hits / (hits + aiHits) : 0.5} />
      <div className={d.boardWrap}>
        <div className={s.board}>
          <div className={s.sea} style={paint("ice")} data-testid="salvo-board" data-turn={over ? "over" : turn}>
            <Waves n={N} />
            {Array.from({ length: N * N }, (_, i) => {
              const shot = shots.has(i);
              const ship = shipAt(setup.aiFleet, i);
              const last = mine[mine.length - 1] === i;
              const [x, y] = xy(i);
              return (
                <button
                  key={i}
                  type="button"
                  className={s.cell}
                  data-cell={i}
                  data-col={x}
                  data-row={y}
                  data-state={shot ? (ship ? "hit" : "miss") : clear.has(i) ? "clear" : undefined}
                  data-last={last || undefined}
                  disabled={shot || over || turn !== "you"}
                  onClick={() => fire(i)}
                  style={{ gridColumn: x + 1, gridRow: y + 1 }}
                  aria-label={shot ? (ship ? "Hit" : "Miss") : `${String.fromCharCode(65 + x)}${y + 1}`}
                >
                  {last && <span className={s.shell} style={flight(i, "you")} />}
                  {shot && (ship ? <Hit fresh={last} /> : <Miss fresh={last} />)}
                </button>
              );
            })}
            {setup.aiFleet.map((sh, k) => (isSunk(sh, shots) || (over && !youDone) ? <Afloat key={k} ship={sh} side="ai" /> : null))}
          </div>
        </div>
        <div className={s.toast}>
          <DuelToast note={note} />
        </div>
        <DuelBanner result={over ? outcome.result : null} sub={over ? (youDone ? `${mine.length} shots against its ${setup.aiPlan.length}` : `It needed ${setup.aiPlan.length} shots`) : undefined} />
      </div>
      <div className={`${d.extra} ${s.fleets}`} data-over={over || undefined}>
        <div className={s.homeBox}>
          <div className={s.home} style={paint("ice")} role="img" aria-label={`Your fleet: ${5 - sunkMine.length} of 5 afloat`}>
            {Array.from({ length: N * N }, (_, i) => {
              const shot = aiShots.has(i);
              const last = lastAi === i;
              return (
                <span key={i} className={s.mini} style={{ gridColumn: (i % N) + 1, gridRow: Math.floor(i / N) + 1 }} data-last={last || undefined}>
                  {last && <span className={s.shell} data-side="ai" style={flight(i, "ai")} />}
                  {shot && (shipAt(setup.yourFleet, i) ? <Hit fresh={last} /> : <Miss fresh={last} />)}
                </span>
              );
            })}
            {setup.yourFleet.map((sh, k) => (
              <Afloat key={k} ship={sh} side="you" />
            ))}
          </div>
        </div>
        <div className={s.status}>
          <p>
            Your fleet <b>{5 - sunkMine.length} of 5</b>
          </p>
          <p>
            Its fleet <b>{5 - sunkEnemy.length} of 5</b>
          </p>
          <span className={s.roster} role="img" aria-label="Enemy fleet">
            {setup.aiFleet.map((sh, k) => (
              <span key={k} className={s.boat} data-sunk={isSunk(sh, shots) || undefined}>
                <Boat size={sh.size} side="ai" />
              </span>
            ))}
          </span>
        </div>
      </div>
      <div className={s.foot} data-over={over || undefined}>
        <DuelFooter over={over} onFinish={finish} hint="Ships never touch: clear water is marked for you." summary={outcome.result === "win" ? `660 + 25 × ${setup.aiPlan.length - mine.length} spare shots` : `25 per hit (${hits})`} />
      </div>
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
