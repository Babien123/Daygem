"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud } from "@/games/kit/GameHud";
import { DuelBanner, DuelFooter, DuelPrompt, DuelTally, DuelToast, duelStyles as d, useAiTurn, useDuelEndSound } from "@/games/kit/Duel";
import type { GameViewProps } from "@/platform/types";
import { allSunk, createSetup, FLEET_CELLS, haloOf, isSunk, N, scoreGame, type Ship, shipAt, xy } from "./logic";
import { SALVO_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Salvo.module.css";

function ShipShape({ ship, kind }: { ship: Ship; kind: "enemy" | "mine" }) {
  const [x, y] = xy(Math.min(...ship.cells));
  return (
    <span
      className={s.ship}
      data-kind={kind}
      style={{ gridColumn: `${x + 1} / span ${ship.vertical ? 1 : ship.size}`, gridRow: `${y + 1} / span ${ship.vertical ? ship.size : 1}` }}
    />
  );
}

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

  useEffect(() => {
    start.current = performance.now();
  }, []);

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
    if (ship) {
      if (isSunk(ship, next)) {
        sfx.solved();
        setNote({ n: performance.now(), text: `${ship.name} sunk!` });
      } else sfx.hit(2);
    } else sfx.whoosh();
    if (!allSunk(setup.aiFleet, next)) setTurn("ai");
  };

  const aiFire = useCallback(() => {
    const i = setup.aiPlan[theirs]!;
    setTheirs((t) => t + 1);
    setLastAi(i);
    const ship = shipAt(setup.yourFleet, i);
    if (ship) {
      const next = new Set(setup.aiPlan.slice(0, theirs + 1));
      sfx.thud();
      if (isSunk(ship, next)) setNote({ n: performance.now(), text: `Your ${ship.name.toLowerCase()} is sunk` });
    }
    setTurn("you");
  }, [setup, theirs]);

  useAiTurn(turn === "ai" && !over, aiFire, 650);

  const finish = useCallback(() => {
    if (finished.current || !over) return;
    finished.current = true;
    onFinish({ score: outcome.points, rounds: [{ quality: outcome.quality, points: outcome.points }], durationMs: Math.round(performance.now() - start.current) });
  }, [over, outcome.points, outcome.quality, onFinish]);

  const aiHits = setup.aiPlan.slice(0, theirs).filter((i) => shipAt(setup.yourFleet, i)).length;

  return (
    <div className={d.game}>
      {tips && <FirstTimeTips tips={SALVO_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={mine.length} label="Shots" prompt={<DuelPrompt over={over} result={outcome.result} turn={turn} text={over ? undefined : "Fire on the enemy waters"} />} score={over ? outcome.points : 0} timer={null} />
      <DuelTally you={`${hits}/${FLEET_CELLS}`} ai={`${aiHits}/${FLEET_CELLS}`} youLabel="Your hits" aiLabel="Its hits" turn={over ? "over" : turn} bar={hits + aiHits ? hits / (hits + aiHits) : 0.5} />
      <div className={s.roster} aria-label="Enemy fleet">
        {setup.aiFleet.map((sh, k) => (
          <span key={k} className={s.pill} data-sunk={isSunk(sh, shots) || undefined}>
            {Array.from({ length: sh.size }, (_, j) => (
              <i key={j} />
            ))}
          </span>
        ))}
      </div>
      <div className={d.boardWrap}>
        <div className={s.sea} data-testid="salvo-board" data-turn={over ? "over" : turn}>
          {Array.from({ length: N * N }, (_, i) => {
            const shot = shots.has(i);
            const ship = shipAt(setup.aiFleet, i);
            const [x, y] = xy(i);
            return (
              <button
                key={i}
                type="button"
                className={s.cell}
                data-cell={i}
                data-state={shot ? (ship ? "hit" : "miss") : clear.has(i) ? "clear" : undefined}
                data-last={mine[mine.length - 1] === i || undefined}
                disabled={shot || over || turn !== "you"}
                onClick={() => fire(i)}
                style={{ gridColumn: x + 1, gridRow: y + 1, "--w": `${((x + y) % 4) * 0.4}s` } as React.CSSProperties}
                aria-label={shot ? (ship ? "Hit" : "Miss") : `${String.fromCharCode(65 + x)}${y + 1}`}
              >
                {shot && ship && <span className={s.flame} />}
                {shot && !ship && <span className={s.splash} />}
              </button>
            );
          })}
          {setup.aiFleet.map((sh, k) => (isSunk(sh, shots) || (over && !youDone) ? <ShipShape key={k} ship={sh} kind="enemy" /> : null))}
        </div>
        <DuelToast note={note} />
        <DuelBanner result={over ? outcome.result : null} sub={over ? (youDone ? `${mine.length} shots against its ${setup.aiPlan.length}` : `It needed ${setup.aiPlan.length} shots`) : undefined} />
      </div>
      <div className={s.homeRow}>
        <div className={s.home} aria-label="Your fleet">
          {Array.from({ length: N * N }, (_, i) => {
            const shot = aiShots.has(i);
            const ship = shipAt(setup.yourFleet, i);
            return <span key={i} className={s.mini} style={{ gridColumn: (i % N) + 1, gridRow: Math.floor(i / N) + 1 }} data-state={shot ? (ship ? "hit" : "miss") : undefined} data-last={lastAi === i || undefined} />;
          })}
          {setup.yourFleet.map((sh, k) => (
            <ShipShape key={k} ship={sh} kind="mine" />
          ))}
        </div>
        <div className={s.homeText}>
          <span className="eyebrow">Your fleet</span>
          <b>{5 - sunkMine.length} of 5 afloat</b>
          <span>The computer fires back after every shot. It hunts at random until it hits.</span>
        </div>
      </div>
      <DuelFooter over={over} onFinish={finish} hint="Ships never touch: clear water is marked for you." summary={outcome.result === "win" ? `660 + 25 × ${setup.aiPlan.length - mine.length} spare shots` : `25 per hit (${hits})`} />
      <div className={d.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
