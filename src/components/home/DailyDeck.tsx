"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { GameArt } from "@/components/platform/GameArt";
import { Icon } from "@/components/ui/Icon";
import btn from "@/components/ui/Button.module.css";
import { categoryById } from "@/platform/categories";
import type { KnownRank } from "@/platform/day-ranks";
import { MIN_CROWD, topPercent } from "@/platform/rank";
import { usePhone } from "@/components/mobile/usePhone";
import { sfx } from "@/platform/sfx";
import type { DailySlotView } from "@/platform/useDaily";
import { bringToTop, cycle, deckOrder } from "./deck";
import s from "./DailyDeck.module.css";

export type DeckLayoutMode = "stack" | "fan";

/** The "welcome back" moment after a game: that card is held on top, face up, then turned over. */
export interface DeckReveal {
  gameId: string;
  /** front: face up on top. back: turned over, still on top. */
  phase: "front" | "back";
}

/** One more card at the very bottom of the pile that isn't a game (yesterday's results). Pile only. */
export interface DeckExtra {
  id: string;
  /** Spoken name of the card. */
  label: string;
  /** The words on its edge while it lies behind. */
  lip: string;
  lipRight?: string;
  /** Category colour variable or colour for its edge. */
  color?: string;
  node: ReactNode;
}

const STACK = [
  { y: 0, scale: 1, rot: -0.5 },
  { y: 33, scale: 0.93, rot: 0 },
  { y: 64, scale: 0.86, rot: 0 },
  { y: 93, scale: 0.79, rot: 0 },
];

function stackTransform(pos: number) {
  const p = STACK[Math.min(pos, STACK.length - 1)]!;
  return `translate3d(0, ${p.y}px, 0) scale(${p.scale}) rotate(${p.rot}deg)`;
}
function fanTransform(i: number, n: number, spread: number) {
  const k = i - (n - 1) / 2;
  return `translate3d(calc(var(--fan-step) * ${k}), ${Math.abs(k) * Math.abs(k) * 10}px, 0) rotate(${k * spread}deg)`;
}

/**
 * Today's games as playing cards. `stack` (phones): a small pile, the next game on top and the others
 * peeking out below; swipe or use the arrow keys to browse, tap a card behind to bring it up.
 * `fan` (wider screens, and any screen once the set is done): the cards side by side, slightly turned.
 * A finished card lies face down: score, place and the shard it earned.
 */
export function DailyDeck({
  slots,
  layout,
  ranks = {},
  reveal = null,
  tough = null,
  gemGlow = "#8b7cf6",
  headingLevel = "h2",
  extra = null,
}: {
  slots: readonly DailySlotView[];
  layout: DeckLayoutMode;
  ranks?: Record<string, KnownRank>;
  reveal?: DeckReveal | null;
  /** Game id flagged "Toughest today". */
  tough?: string | null;
  gemGlow?: string;
  headingLevel?: "h2" | "h3";
  extra?: DeckExtra | null;
}) {
  const phone = usePhone();
  const base = useMemo(() => deckOrder(slots), [slots]);
  // The extra card's place in the order: after every game.
  const X = slots.length;
  const pile = useMemo(() => (extra ? [...base.order, X] : base.order), [base.order, extra, X]);
  const baseKey = pile.join(",");
  const revealIdx = reveal ? (slots.find((x) => x.game?.id === reveal.gameId)?.index ?? null) : null;
  // Browsing (swipes, taps, arrow keys) is a view on top of the real order; it resets whenever the
  // real order changes and on every visit, so "first unplayed on top" is what you come back to.
  const [browse, setBrowse] = useState<number[] | null>(null);
  useEffect(() => setBrowse(null), [baseKey, layout]);

  const holding = revealIdx !== null;
  const fan = layout === "fan" || (base.fan && !holding);
  const order = holding ? bringToTop(pile, revealIdx) : (browse ?? pile);
  const total = slots.length;
  const playable = !fan && !holding && order.length > 1;

  const root = useRef<HTMLDivElement>(null);
  const cardEls = useRef(new Map<number, HTMLDivElement>());
  const focusTop = useRef(false);
  useEffect(() => {
    if (!focusTop.current) return;
    focusTop.current = false;
    const el = cardEls.current.get(order[0]!);
    el?.querySelector<HTMLElement>("[data-primary]")?.focus({ preventScroll: true });
  }, [order]);

  const turn = (dir: 1 | -1, viaKeyboard = false) => {
    if (!playable) return;
    focusTop.current = viaKeyboard;
    sfx.flip();
    setBrowse(cycle(order, dir));
  };
  const raise = (index: number) => {
    if (fan || holding) return;
    focusTop.current = true;
    sfx.flip();
    setBrowse(bringToTop(order, index));
  };

  // ---- Swipe on the top card -------------------------------------------------------------------
  const drag = useRef<{ id: number; x: number; y: number; dx: number; mode: "idle" | "x" | "y"; el: HTMLDivElement; moved: boolean } | null>(null);
  const swallowClick = useRef(false);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>, index: number) => {
    if (!playable || order[0] !== index || (e.pointerType === "mouse" && e.button !== 0)) return;
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, mode: "idle", el: e.currentTarget, moved: false };
    swallowClick.current = false;
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (d.mode === "idle") {
      // Lock the direction after the first 10 px, so scrolling the page never drags a card.
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      d.mode = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (d.mode === "x") {
        try {
          d.el.setPointerCapture(d.id);
        } catch {
          /* ignore */
        }
        d.el.style.transition = "none";
      }
    }
    if (d.mode !== "x") return;
    d.dx = dx;
    d.moved = true;
    const w = d.el.offsetWidth || 1;
    d.el.style.transform = `translate3d(${dx}px, ${Math.abs(dx) * 0.04}px, 0) rotate(${Math.max(-8, Math.min(8, (dx / w) * 14))}deg)`;
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (d.mode !== "x") return;
    swallowClick.current = d.moved;
    const w = d.el.offsetWidth || 1;
    const far = !cancelled && Math.abs(d.dx) > w * 0.3;
    d.el.style.transition = "";
    if (!far) {
      // Not far enough: spring back to the top of the pile.
      d.el.style.transform = stackTransform(0);
      return;
    }
    const dir = d.dx > 0 ? 1 : -1;
    d.el.style.transition = "transform 200ms cubic-bezier(.3,0,.8,.4)";
    d.el.style.transform = `translate3d(${dir * w * 1.15}px, 30px, 0) rotate(${dir * 12}deg)`;
    window.setTimeout(() => {
      d.el.style.transition = "";
      sfx.flip();
      setBrowse((b) => cycle(b ?? pile, 1));
    }, 190);
  };
  // After a swipe the card's place changes, and React writes the new transform. After a spring-back
  // nothing changed for React, so the inline transform set above is already the right one.

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      turn(1, true);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      turn(-1, true);
    }
  };

  // Pressing Play: the card swells towards you as the game's intro loads over it.
  const onPlay = (e: React.MouseEvent<HTMLAnchorElement>, index: number) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const el = cardEls.current.get(index);
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const from = el.style.transform || "none";
    el.animate([{ transform: from, opacity: 1 }, { transform: `${from} scale(1.07)`, opacity: 0.25 }], { duration: 320, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" });
  };

  const Title = headingLevel;
  const n = slots.length;
  return (
    <div
      ref={root}
      className={s.deck}
      data-layout={fan ? "fan" : "stack"}
      data-count={n}
      data-all-done={base.fan || undefined}
      data-holding={holding || undefined}
      data-extra={(extra && !fan) || undefined}
      role="group"
      aria-roledescription="card stack"
      aria-label={`Today's ${n === 3 ? "three" : n} games${fan ? "" : ". Use the arrow keys to browse"}`}
      onKeyDown={onKeyDown}
      onClickCapture={(e) => {
        if (swallowClick.current) {
          swallowClick.current = false;
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      style={{ ["--gem" as string]: gemGlow }}
      data-testid="daily-deck"
    >
      {slots.map((slot) => {
        const pos = order.indexOf(slot.index);
        const g = slot.game;
        const done = slot.state === "done";
        const isReveal = holding && slot.index === revealIdx;
        const faceDown = done && !(isReveal && reveal!.phase === "front");
        const top = fan || pos === 0;
        const transform = fan ? fanTransform(slot.index, n, base.fan && phone ? 6 : 1.8) : stackTransform(pos);
        const cat = g ? categoryById(g.category) : null;
        const rank = g ? ranks[g.id] : undefined;
        const state = !g || slot.state === "locked" ? "locked" : done ? "done" : "open";
        const label = g ? `${g.title}, ${cat!.label}, ${done ? `done, ${slot.result?.score.toLocaleString("en-US")} points` : "not played"}, ${slot.index + 1} of ${total}` : `Coming soon, ${slot.index + 1} of ${total}`;
        return (
          <div
            key={slot.index}
            ref={(el) => {
              if (el) cardEls.current.set(slot.index, el);
              else cardEls.current.delete(slot.index);
            }}
            className={s.card}
            role="group"
            aria-label={label}
            data-state={state}
            data-pos={fan ? undefined : pos}
            data-top={top || undefined}
            data-next={(!fan && pos === 0 && state === "open") || (fan && state === "open" && slot.index === base.order[0]) || undefined}
            data-down={faceDown || undefined}
            data-testid={g ? `daily-card-${g.id}` : undefined}
            style={{ transform, zIndex: fan ? 1 : 10 - pos, ["--c" as string]: g ? `var(--cat-${g.category})` : "var(--text-3)" }}
            onPointerDown={(e) => onPointerDown(e, slot.index)}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e)}
            onPointerCancel={(e) => endDrag(e, true)}
          >
            <div className={s.flip}>
              {/* ---- Front: the game ---- */}
              <div className={`${s.face} ${s.front}`} inert={!top || faceDown || undefined}>
                {g ? (
                  <>
                    <div className={s.cover}>
                      <GameArt id={g.id} category={g.category} Cover={g.status === "live" ? g.Cover : undefined} bare />
                      <span className={s.tag}>
                        <i aria-hidden />
                        {cat!.label}
                      </span>
                      <span className={`${s.count} num`} aria-hidden>
                        {slot.index + 1} / {total}
                      </span>
                    </div>
                    <div className={s.body}>
                      <Title className={s.title}>{g.title}</Title>
                      <p className={s.tagline}>{g.tagline}</p>
                      {tough === g.id && state === "open" && (
                        <span className={s.tough} data-testid="toughest">
                          Toughest today
                        </span>
                      )}
                      {state === "open" && (
                        <div className={s.playRow}>
                          <Link href={`/play/${g.id}?mode=daily`} className={`${btn.btn} ${btn.accent} ${btn.lg} ${s.play}`} data-primary onClick={(e) => onPlay(e, slot.index)} aria-label={`Play ${g.title}`}>
                            <Icon name="play" size={12} /> Play
                          </Link>
                          <span className={`${s.mins} num`}>~{Math.max(1, Math.round(g.durationSec / 60))} min</span>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className={s.locked}>
                    <Icon name="lock" size={22} />
                    <span>Coming soon</span>
                  </div>
                )}
              </div>

              {/* ---- Back: how it went ---- */}
              {g && done && (
                <div className={`${s.face} ${s.back}`} inert={!top || !faceDown || undefined}>
                  <div className={s.backTop}>
                    <span className={s.tag}>
                      <i aria-hidden />
                      {cat!.label}
                    </span>
                    <span className={s.check} aria-hidden>
                      <Icon name="check" size={13} />
                    </span>
                  </div>
                  <Title className={s.backTitle}>{g.title}</Title>
                  <div className={s.score}>
                    <b className="num">{slot.result?.score.toLocaleString("en-US")}</b>
                    <span>points</span>
                  </div>
                  {rank ? (
                    <div className={s.place} data-testid="card-place">
                      <b className="num">#{rank.rank.toLocaleString("en-US")}</b> of <span className="num">{rank.players.toLocaleString("en-US")}</span>
                      {rank.players >= MIN_CROWD && topPercent(rank.rank, rank.players) <= 50 && <em className="num">Top {topPercent(rank.rank, rank.players)}%</em>}
                    </div>
                  ) : (
                    <div className={s.place}>Locked in</div>
                  )}
                  {slot.result && slot.result.rounds.length > 0 && slot.result.rounds.length <= 24 && (
                    <div className={s.pattern} role="img" aria-label={`${slot.result.rounds.filter((r) => r.points > 0).length} of ${slot.result.rounds.length} rounds correct`}>
                      {slot.result.rounds.map((r, i) => (
                        <i key={i} data-q={r.quality >= 0.8 ? "high" : r.quality >= 0.4 ? "mid" : r.quality > 0 ? "low" : "miss"} />
                      ))}
                    </div>
                  )}
                  <Link href={`/play/${g.id}?mode=practice`} className={s.again} data-primary>
                    Play again<span className="sr-only"> as practice: {g.title}</span>
                  </Link>
                  <span className={s.shard} data-shard-from={g.id} aria-hidden>
                    <i />
                  </span>
                </div>
              )}
            </div>

            {/* ---- Behind the top card only the lip shows; the whole card is one button. ---- */}
            {!fan && g && (
              <button type="button" className={s.veil} tabIndex={pos === 0 ? -1 : 0} aria-hidden={pos === 0 || undefined} disabled={pos === 0 || holding} onClick={() => raise(slot.index)} aria-label={`Show ${g.title}, ${cat!.label}, ${done ? "done" : "not played"}`}>
                <span className={s.lip}>
                  <span className={s.lipName}>
                    <i aria-hidden />
                    {g.title} <span aria-hidden>·</span> {cat!.label}
                  </span>
                  {done ? (
                    <span className={`${s.lipDone} num`}>
                      <Icon name="check" size={11} /> {slot.result?.score.toLocaleString("en-US")}
                    </span>
                  ) : (
                    <span className="num">{slot.index + 1}</span>
                  )}
                </span>
              </button>
            )}
          </div>
        );
      })}
      {extra && !fan && (() => {
        const pos = order.indexOf(X);
        return (
          <div
            key={extra.id}
            ref={(el) => {
              if (el) cardEls.current.set(X, el);
              else cardEls.current.delete(X);
            }}
            className={`${s.card} ${s.extra}`}
            role="group"
            aria-label={extra.label}
            data-state="extra"
            data-pos={pos}
            data-top={pos === 0 || undefined}
            data-testid={`deck-${extra.id}`}
            style={{ transform: stackTransform(pos), zIndex: 10 - pos, ["--c" as string]: extra.color ?? "var(--text-3)" }}
            onPointerDown={(e) => onPointerDown(e, X)}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e)}
            onPointerCancel={(e) => endDrag(e, true)}
          >
            <div className={`${s.face} ${s.extraFace}`} inert={pos !== 0 || undefined}>
              {extra.node}
            </div>
            <button type="button" className={s.veil} tabIndex={pos === 0 ? -1 : 0} aria-hidden={pos === 0 || undefined} disabled={pos === 0 || holding} onClick={() => raise(X)} aria-label={`Show ${extra.label}`}>
              <span className={s.lip}>
                <span className={s.lipName}>
                  <i aria-hidden />
                  {extra.lip}
                </span>
                {extra.lipRight && <span className="num">{extra.lipRight}</span>}
              </span>
            </button>
          </div>
        );
      })()}
      <span className={s.floor} aria-hidden />
    </div>
  );
}

/** The same footprint while today's set loads, so nothing below it moves. */
export function DailyDeckSkeleton({ layout }: { layout: DeckLayoutMode }) {
  return (
    <div className={s.deck} data-layout={layout} data-count={3} aria-hidden>
      {[0, 1, 2].map((i) => (
        <div key={i} className={`${s.card} ${s.skel}`} data-pos={layout === "stack" ? i : undefined} style={{ transform: layout === "fan" ? fanTransform(i, 3, 1.8) : stackTransform(i), zIndex: 10 - i }}>
          <div className={`${s.skelIn} skeleton`} />
        </div>
      ))}
    </div>
  );
}

/** One dash per game under the pile: done, next, or still to play. */
export function DeckDots({ slots, nextIndex }: { slots: readonly DailySlotView[]; nextIndex: number | undefined }) {
  const done = slots.filter((x) => x.state === "done").length;
  return (
    <div className={s.dots} role="img" aria-label={`${done} of ${slots.length} games done`}>
      {slots.map((x) => (
        <i key={x.index} data-state={x.state === "done" ? "done" : x.index === nextIndex ? "next" : "todo"} />
      ))}
    </div>
  );
}
