"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import type { GameViewProps } from "@/platform/types";
import { type Bidder, COLLECTION, type Col, COLS, createDay, freshBidders, LOTS, PERSONA_TEXT, playLot, pointsOf, scoreAuction, SET_BONUS, worthTo } from "./logic";
import { AUCTION_TIPS } from "./tips";
import s from "./Auction.module.css";
import { sfx } from "@/platform/sfx";
import { ColIcon } from "./Icons";

type Phase = "bid" | "reveal" | "over";
interface Round {
  bids: number[];
  winner: number | null;
}

export function AuctionGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("auction");
  const day = useMemo(() => createDay(seed), [seed]);
  const [bidders, setBidders] = useState<Bidder[]>(freshBidders);
  const [lot, setLot] = useState(0);
  const [bid, setBid] = useState(0);
  const [phase, setPhase] = useState<Phase>("bid");
  const [rounds, setRounds] = useState<Round[]>([]);
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const me = bidders[0]!;
  const current = day.lots[Math.min(lot, LOTS - 1)]!;
  const fair = Math.round(me.coins / Math.max(1, LOTS - lot));
  const worth = worthTo(me.won, current);
  const completes = me.won.filter((l) => l.col === current.col).length % 3 === 2;
  const last = rounds[rounds.length - 1];
  const result = scoreAuction(bidders);

  useEffect(() => {
    setBid((b) => Math.min(b, me.coins));
  }, [me.coins]);

  const place = () => {
    if (phase !== "bid") return;
    const r = playLot(day, bidders, lot, bid);
    setBidders(r.bidders);
    setRounds([...rounds, { bids: r.bids, winner: r.winner }]);
    setPhase("reveal");
    sfx.flip();
    window.setTimeout(() => (r.winner === 0 ? sfx.correct(2) : r.winner === null ? sfx.near() : sfx.back()), 260);
  };
  const next = () => {
    if (phase !== "reveal") return;
    if (lot + 1 >= LOTS) {
      sfx.solved();
      return setPhase("over");
    }
    setLot(lot + 1);
    setBid(Math.min(bidders[0]!.coins, Math.round(bidders[0]!.coins / (LOTS - lot - 1))));
    setPhase("bid");
  };
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    onFinish({ score: result.points, rounds: [{ quality: result.place === 1 ? 1 : result.place === 2 ? 0.6 : 0.25, points: result.points }], durationMs: Math.round(performance.now() - start.current) });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") phase === "bid" ? place() : phase === "reveal" ? next() : finish();
      if (phase !== "bid") return;
      if (e.key === "ArrowUp" || e.key === "+") setBid((b) => Math.min(me.coins, b + 1));
      if (e.key === "ArrowDown" || e.key === "-") setBid((b) => Math.max(0, b - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const names = ["You", ...day.rivals.map((r) => r.name)];
  const prompt =
    phase === "over" ? (
      <span className={result.place === 1 ? s.good : undefined}>{result.place === 1 ? (result.bonus === 300 ? "Top collector!" : "Shared first place") : `You finished ${["", "1st", "2nd", "3rd", "4th"][result.place]}`}</span>
    ) : phase === "reveal" && last ? (
      last.winner === null ? (
        "No bids. The lot goes unsold"
      ) : (
        <span className={last.winner === 0 ? s.good : undefined}>
          {last.winner === 0 ? "Yours" : `${names[last.winner]} wins it`} for {last.bids[last.winner]}
        </span>
      )
    ) : (
      "Sealed bid. Highest wins"
    );

  return (
    <div className={s.game}>
      {tips && <FirstTimeTips tips={AUCTION_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={Math.min(lot + 1, LOTS)} rounds={LOTS} label="Lot" prompt={prompt} score={result.points} timer={null} />

      <ol className={s.strip} aria-label="Lots">
        {day.lots.map((l, i) => {
          const r = rounds[i];
          return (
            <li key={i} className={s.stripLot} data-state={i < rounds.length ? "sold" : i === lot ? "now" : "later"} style={{ ["--c" as string]: COLLECTION[l.col].color }} title={`${l.name}, ${l.value}`}>
              <ColIcon col={l.col} size={14} />
              <span className="num">{l.value}</span>
              {r && <span className={s.stripWho} data-you={r.winner === 0 || undefined}>{r.winner === null ? "–" : names[r.winner]![0]}</span>}
            </li>
          );
        })}
      </ol>

      {phase !== "over" && (
        <section className={s.lot} key={lot} style={{ ["--c" as string]: COLLECTION[current.col].color }} data-testid="auction-lot" data-value={current.value}>
          <div className={s.lotArt}>
            <ColIcon col={current.col} size={54} />
          </div>
          <div className={s.lotText}>
            <span className="eyebrow">{COLLECTION[current.col].name}</span>
            <span className={s.lotName}>{current.name}</span>
            <span className={s.lotWorth}>
              {current.value} points
              {worth > current.value && (
                <b className={s.setHint}>{completes ? ` · completes your set (+${SET_BONUS})` : " · builds toward a set"}</b>
              )}
            </span>
          </div>
        </section>
      )}

      <div className={s.seats}>
        {bidders.map((b, k) => {
          const rival = k ? day.rivals[k - 1]! : null;
          const pts = pointsOf(b.won);
          const won = phase === "reveal" && last?.winner === k;
          return (
            <div key={k} className={s.seat} data-you={k === 0 || undefined} data-won={won || undefined} data-testid={`seat-${k}`}>
              <span className={s.seatName}>{names[k]}</span>
              <span className={s.seatSub}>{rival ? (rival.persona === "curator" ? `Collects ${COLLECTION[rival.fav].name.toLowerCase()}` : PERSONA_TEXT[rival.persona]) : "That's you"}</span>
              <span className={s.seatCoins}>
                <span className={s.coin} />
                <span className="num">{b.coins}</span>
              </span>
              <span className={s.seatWon}>
                {COLS.map((c) =>
                  b.won
                    .filter((l) => l.col === c)
                    .map((l, i) => (
                      <span key={`${c}${i}`} style={{ background: COLLECTION[c].color }} title={l.name} />
                    )),
                )}
              </span>
              <span className={s.seatPts}>
                <b className="num">{pts.total}</b> pts
              </span>
              {phase === "reveal" && last && (
                <span className={s.bid} style={{ animationDelay: `${k * 160}ms` }} data-won={won || undefined}>
                  {last.bids[k]}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {phase === "bid" && (
        <div className={s.bidBox}>
          <div className={s.bidRow}>
            <button type="button" className={s.step} onClick={() => setBid(Math.max(0, bid - 1))} aria-label="Lower bid" disabled={bid <= 0}>
              −
            </button>
            <span className={s.bidNum} data-testid="auction-bid">
              <span className="num">{bid}</span>
              <span className={s.of}>of {me.coins}</span>
            </span>
            <button type="button" className={s.step} onClick={() => setBid(Math.min(me.coins, bid + 1))} aria-label="Raise bid" disabled={bid >= me.coins}>
              +
            </button>
          </div>
          <input className={s.slider} type="range" min={0} max={me.coins} value={bid} onChange={(e) => setBid(Number(e.target.value))} aria-label="Your bid" style={{ ["--p" as string]: `${me.coins ? (bid / me.coins) * 100 : 0}%` }} />
          <div className={s.quick}>
            <button type="button" onClick={() => setBid(0)}>
              Pass (0)
            </button>
            <button type="button" onClick={() => setBid(Math.min(me.coins, fair))}>
              Fair share ({Math.min(me.coins, fair)})
            </button>
            <button type="button" onClick={() => setBid(me.coins)}>
              All in ({me.coins})
            </button>
          </div>
          <button type="button" className={s.go} onClick={place}>
            {bid === 0 ? "Pass" : `Bid ${bid}`}
          </button>
        </div>
      )}

      {phase === "over" && (
        <section className={s.final} data-testid="auction-final">
          {bidders
            .map((b, k) => ({ k, p: pointsOf(b.won), coins: b.coins }))
            .sort((a, b) => b.p.total - a.p.total)
            .map((x, i) => (
              <div key={x.k} className={s.finalRow} data-you={x.k === 0 || undefined}>
                <span className={s.place}>{i + 1}</span>
                <span className={s.finalName}>{names[x.k]}</span>
                <span className={s.finalParts}>
                  {x.p.items} from lots{x.p.sets ? ` + ${x.p.sets} sets` : ""}
                </span>
                <b className="num">{x.p.total}</b>
              </div>
            ))}
        </section>
      )}

      <div className={s.footer}>
        <span className={s.hint}>
          {phase === "bid" ? "Coins left at the end are worth nothing." : phase === "over" ? `${result.mine} points × 10${result.bonus ? ` + ${result.bonus} for first place` : ""}` : "Ties go to whoever has more coins left."}
        </span>
        {phase === "reveal" && (
          <button type="button" className={s.go} onClick={next} ref={focusNoScroll}>
            {lot + 1 >= LOTS ? "Final standings" : "Next lot"} →
          </button>
        )}
        {phase === "over" && (
          <button type="button" className={s.go} onClick={finish} ref={focusNoScroll}>
            See results →
          </button>
        )}
      </div>
      <div className={s.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}
