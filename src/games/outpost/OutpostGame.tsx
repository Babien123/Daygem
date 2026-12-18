"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import type { GameViewProps } from "@/platform/types";
import { type Action, BUILDINGS, canDo, createDay, EVENTS, finalScore, KINDS, type Kind, MONUMENT_VALUE, type Payout, scoreRun, solve, startTown, step, type Town, TURNS } from "./logic";
import { EventIcon, KIND_COLOR, KindIcon } from "./Icons";
import { OUTPOST_TIPS } from "./tips";
import { sfx } from "@/platform/sfx";
import s from "./Outpost.module.css";

interface Done {
  action: Action;
  before: Town;
  payout: Payout;
}

const label = (a: Action) => (a === "trade" ? "Trade" : BUILDINGS[a].name);

export function OutpostGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("outpost");
  const day = useMemo(() => createDay(seed), [seed]);
  const [town, setTown] = useState<Town>(startTown);
  const [log, setLog] = useState<Done[]>([]);
  const [peek, setPeek] = useState<number | null>(null);
  const [hover, setHover] = useState<Action | null>(null);
  const [hints, setHints] = useState(false);
  useEffect(() => {
    try {
      setHints(localStorage.getItem("daygem:outpost-hints") === "1");
    } catch {
      /* ignore */
    }
  }, []);
  const toggleHints = () => {
    setHints(!hints);
    sfx.toggle(!hints);
    try {
      localStorage.setItem("daygem:outpost-hints", hints ? "0" : "1");
    } catch {
      /* ignore */
    }
  };
  const start = useRef(0);
  const finished = useRef(false);

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const turn = log.length;
  const over = turn >= TURNS;
  const offer = day.offers[Math.min(turn, TURNS - 1)]!;
  const event = over ? null : day.events[turn]!;
  const lastPay = log[log.length - 1]?.payout;
  const best = useMemo(() => (over ? solve(day) : null), [over, day]);
  const result = best ? scoreRun(finalScore(town), best.best) : null;

  const act = (a: Action) => {
    if (over || !canDo(town, a, offer)) return;
    const r = step(town, a, event);
    setLog([...log, { action: a, before: town, payout: r.payout }]);
    if (a === "trade") sfx.coin();
    else sfx.place();
    if (log.length + 1 >= TURNS) window.setTimeout(() => sfx.solved(), 400);
    setTown(r.town);
    setHover(null);
    setPeek(null);
  };
  const undo = () => {
    const prev = log[log.length - 1];
    if (!prev) return;
    setTown(prev.before);
    setLog(log.slice(0, -1));
    sfx.back();
  };
  const finish = () => {
    if (finished.current || !result) return;
    finished.current = true;
    onFinish({ score: result.points, rounds: [{ quality: result.ratio, points: result.points }], durationMs: Math.round(performance.now() - start.current) });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (over) return e.key === "Enter" && finish();
      const keys: Action[] = [...offer, "trade"];
      const k = Number(e.key);
      if (k >= 1 && k <= keys.length) act(keys[k - 1]!);
      if (e.key === "Backspace" || (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey))) undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const peekTurn = peek ?? (turn + 1 < TURNS ? turn + 1 : null);
  /** Rough value by the end: do `a` now and only trade afterwards, compared with trading every turn. */
  const byEnd = (a: Action) => {
    const rest = (t0: Town) => {
      let t = t0;
      for (let k = turn + 1; k < TURNS; k++) t = step(t, "trade", day.events[k]!).town;
      return finalScore(t);
    };
    return rest(step(town, a, event).town) - rest(step(town, "trade", event).town);
  };
  const preview = hover && !over && canDo(town, hover, offer) ? step(town, hover, event).payout : null;

  const prompt = over ? (
    <span className={result?.perfect ? s.perfect : undefined}>{result?.perfect ? "Perfect town!" : "Town complete"}</span>
  ) : event ? (
    <span className={s.eventPrompt}>
      <EventIcon kind={event} /> {EVENTS[event].name}: {EVENTS[event].text.toLowerCase()}
    </span>
  ) : (
    "Build one, or trade"
  );

  return (
    <div className={s.game}>
      {tips && <FirstTimeTips tips={OUTPOST_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={Math.min(turn + 1, TURNS)} rounds={TURNS} label="Turn" prompt={prompt} score={finalScore(town)} timer={null} />

      <ol className={s.timeline} aria-label="Turns and events">
        {day.events.map((ev, t) => (
          <li key={t}>
            <button
              type="button"
              className={s.slot}
              data-state={t < turn ? "past" : t === turn ? "now" : "future"}
              data-peek={(t === peekTurn && t > turn && !over) || undefined}
              onClick={() => t > turn && setPeek(t)}
              aria-label={`Turn ${t + 1}${ev ? `, ${EVENTS[ev].name}` : ""}`}
            >
              <span className={s.slotNum}>{t + 1}</span>
              <span className={s.slotIcon}>{ev ? <EventIcon kind={ev} size={15} /> : t < turn ? <KindIcon kind={log[t]!.action} size={15} /> : null}</span>
            </button>
          </li>
        ))}
      </ol>

      <section className={s.town} aria-label="Your town">
        <div className={s.purse}>
          <span className="eyebrow">Gold</span>
          <span className={`${s.gold} num`} key={`g${turn}`} data-testid="outpost-gold">
            {town.gold}
          </span>
          {lastPay && (
            <span key={`p${turn}`} className={s.payout} data-neg={lastPay.total < 0 || undefined}>
              {lastPay.total >= 0 ? "+" : "−"}
              {Math.abs(lastPay.total)}
            </span>
          )}
        </div>
        <div className={s.buildings}>
          {KINDS.every((k) => town[k] === 0) && <span className={s.empty}>Empty land. Build something.</span>}
          {KINDS.filter((k) => town[k] > 0).map((k) => {
            const pay = lastPay ? (k === "monument" ? null : lastPay[k]) : null;
            return (
              <div key={k} className={s.bld} style={{ ["--c" as string]: KIND_COLOR[k] }} data-kind={k}>
                <span className={s.bldIcons}>
                  {Array.from({ length: Math.min(town[k], 6) }, (_, i) => (
                    <span key={i} className={s.bldIcon} style={{ animationDelay: `${i * 40}ms` }}>
                      <KindIcon kind={k} size={20} />
                    </span>
                  ))}
                  {town[k] > 6 && <span className={s.more}>+{town[k] - 6}</span>}
                </span>
                <span className={s.bldName}>
                  {town[k]}× {BUILDINGS[k].name}
                </span>
                <span className={s.bldPay}>{k === "monument" ? `${town[k] * MONUMENT_VALUE} at end` : pay !== null && pay !== undefined ? `+${pay} last turn` : ""}</span>
              </div>
            );
          })}
        </div>
      </section>

      {over && best && result ? (
        <section className={s.summary} data-testid="outpost-summary">
          <div className={s.sumRow}>
            <div>
              <span className="eyebrow">Your town</span>
              <span className={`${s.sumNum} num`}>{finalScore(town)}</span>
            </div>
            <div>
              <span className="eyebrow">Best possible</span>
              <span className={`${s.sumNum} num`} data-testid="outpost-best">
                {best.best}
              </span>
            </div>
            <div>
              <span className="eyebrow">Points</span>
              <span className={`${s.sumNum} num`} data-tone="gain">
                {result.points}
              </span>
            </div>
          </div>
          <div className={s.plans}>
            <PlanRow title="You" plan={log.map((l) => l.action)} />
            <PlanRow title="Best" plan={best.plan} compare={log.map((l) => l.action)} />
          </div>
        </section>
      ) : (
        <>
          <div className={s.offers} data-testid="outpost-offers">
            {([...offer, "trade"] as Action[]).map((a, i) => {
              const ok = canDo(town, a, offer);
              const cost = a === "trade" ? 0 : BUILDINGS[a].cost;
              return (
                <button
                  key={`${turn}-${a}`}
                  type="button"
                  className={s.card}
                  data-kind={a}
                  style={{ ["--c" as string]: KIND_COLOR[a], animationDelay: `${i * 50}ms` }}
                  disabled={!ok}
                  onClick={() => act(a)}
                  onPointerEnter={() => setHover(a)}
                  onPointerLeave={() => setHover(null)}
                  onFocus={() => setHover(a)}
                  onBlur={() => setHover(null)}
                  aria-label={`${label(a)}${cost ? `, costs ${cost}` : ""}`}
                >
                  <span className={s.cardTop}>
                    <KindIcon kind={a} size={26} />
                    <span className={s.cost} data-short={(!ok && a !== "trade") || undefined}>
                      {a === "trade" ? "+2" : `${cost}`}
                      <span className={s.coin} />
                    </span>
                  </span>
                  <span className={s.cardName}>{label(a)}</span>
                  <span className={s.cardText}>{a === "trade" ? "Take 2 gold and build nothing" : BUILDINGS[a as Kind].text}</span>
                  {hints && ok && a !== "trade" && (
                    <span className={s.worth} data-neg={byEnd(a) < 0 || undefined}>
                      {byEnd(a) >= 0 ? "+" : "−"}
                      {Math.abs(byEnd(a))} by the end vs trading
                    </span>
                  )}
                  <span className={s.key} aria-hidden>
                    {i + 1}
                  </span>
                </button>
              );
            })}
          </div>
          <div className={s.footer}>
            <span className={s.hint}>
              {preview ? (
                <>
                  Payout after this: <b className={preview.total >= 0 ? s.pos : s.neg}>{preview.total >= 0 ? `+${preview.total}` : preview.total}</b>
                  {preview.tax > 0 && ` (after ${preview.tax} tax)`}
                </>
              ) : peekTurn !== null ? (
                <>
                  Turn {peekTurn + 1} offers{" "}
                  {day.offers[peekTurn]!.map((k, i) => (
                    <Fragment key={k}>
                      {i > 0 && " · "}
                      <b style={{ color: KIND_COLOR[k] }}>{BUILDINGS[k].name}</b>
                    </Fragment>
                  ))}
                  {day.events[peekTurn] && <> · {EVENTS[day.events[peekTurn]!].name}</>}
                </>
              ) : (
                "Last turn. Make it count."
              )}
            </span>
            <span className={s.tools}>
              <button type="button" className={s.ghost} onClick={toggleHints} aria-pressed={hints} data-on={hints || undefined}>
                Hints {hints ? "on" : "off"}
              </button>
              <button type="button" className={s.ghost} onClick={undo} disabled={!log.length}>
                ↶ Undo
              </button>
            </span>
          </div>
        </>
      )}

      {over && (
        <div className={s.footer}>
          <span className={s.hint}>{result?.perfect ? "You matched the best plan. +200 bonus." : `${Math.round((result?.ratio ?? 0) * 100)}% of the best town.`}</span>
          <button type="button" className={s.next} onClick={finish} ref={focusNoScroll}>
            See results →
          </button>
        </div>
      )}
      <div className={s.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}

function PlanRow({ title, plan, compare }: { title: string; plan: Action[]; compare?: Action[] }) {
  return (
    <div className={s.plan}>
      <span className={s.planTitle}>{title}</span>
      <ol>
        {plan.map((a, i) => (
          <li key={i} title={label(a)} data-diff={(compare && compare[i] !== a) || undefined}>
            <KindIcon kind={a} size={18} />
          </li>
        ))}
      </ol>
    </div>
  );
}
