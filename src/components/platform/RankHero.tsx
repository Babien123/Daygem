"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { rankAfterFinish, SERVER_SYNC } from "@/platform/server-sync";
import { sfx } from "@/platform/sfx";
import s from "./RankHero.module.css";

/**
 * Where this run puts you, as the centre of the results screen: "#10 of 248 players today".
 * The number rolls down from last place to yours while a marker climbs the field of players.
 *
 * Sources, best first: today's real board (dailies, once the run has reached the server), your league
 * on this daily, or your own earlier runs of this game (free play: "your 3rd best of 12 runs").
 */
export interface RankSource {
  /** Local fallback when the server has no rank (or isn't on). */
  local: { rank: number; of: number; kind: "league" | "runs" } | null;
  daily: { gameId: string; puzzle: number } | null;
  /** Text kept for the percentile line (tests and screen readers). */
  pct: { value: number; of: string } | null;
}

type Shown = { rank: number; of: number; kind: "today" | "league" | "runs" };

const ordinal = (n: number) => {
  const v = n % 100;
  const suf = v >= 11 && v <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suf}`;
};

export function RankHero({ source, delayMs = 1250 }: { source: RankSource; delayMs?: number }) {
  const [server, setServer] = useState<{ rank: number; players: number } | null | "waiting">(source.daily && SERVER_SYNC ? "waiting" : null);
  useEffect(() => {
    if (!source.daily || !SERVER_SYNC) return;
    let live = true;
    // Never hold the moment for long: after 4 s the local rank shows instead.
    const give = window.setTimeout(() => live && setServer((x) => (x === "waiting" ? null : x)), 4000);
    void rankAfterFinish(source.daily.gameId, source.daily.puzzle).then((r) => live && setServer(r));
    return () => {
      live = false;
      window.clearTimeout(give);
    };
  }, [source.daily]);

  const shown: Shown | null =
    server && server !== "waiting" && server.players > 0
      ? { rank: server.rank, of: server.players, kind: "today" }
      : server === "waiting"
        ? null
        : source.local
          ? { ...source.local }
          : null;

  // Start rolling after the score has landed (or as soon as a late rank arrives).
  const [go, setGo] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setGo(true), delayMs);
    return () => window.clearTimeout(id);
  }, [delayMs]);

  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    if (!go || !shown) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || shown.of <= 1) {
      setN(shown.rank);
      return;
    }
    const from = shown.of;
    const to = shown.rank;
    const dur = Math.min(1500, 700 + (from - to) * 14);
    const t0 = performance.now();
    let last = from;
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / dur));
      const v = Math.round(from - (from - to) * (1 - Math.pow(1 - t, 3)));
      if (v !== last) {
        last = v;
        if (from - to < 40 || v % 3 === 0) sfx.blip(t);
      }
      setN(v);
      if (t < 1) raf = requestAnimationFrame(step);
      else if (to <= Math.max(3, Math.ceil(from * 0.1))) sfx.sparkle();
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [go, shown?.rank, shown?.of, shown?.kind]);

  if (server === "waiting") {
    return (
      <div className={s.card} data-state="waiting" aria-live="polite">
        <div className={s.finding}>
          <span className={s.dots} aria-hidden>
            <i />
            <i />
            <i />
          </span>
          Finding your place among today&apos;s players…
        </div>
      </div>
    );
  }
  if (!shown) return null;

  const { rank, of, kind } = shown;
  const first = kind === "runs" && of === 1;
  const topShare = of > 1 ? (rank - 1) / (of - 1) : 0; // 0 = first
  const tier = rank === 1 ? "gold" : rank === 2 ? "silver" : rank === 3 ? "bronze" : topShare <= 0.1 ? "top" : topShare <= 0.5 ? "upper" : "rest";
  const topPct = Math.max(1, Math.ceil((rank / of) * 100));
  const shownN = n ?? of;
  const label =
    kind === "today" ? (
      <>
        of <b className="num">{of.toLocaleString("en-US")}</b> {of === 1 ? "player" : "players"} today
      </>
    ) : kind === "league" ? (
      <>
        of <b className="num">{of}</b> in your league today
      </>
    ) : first ? (
      <>The score to beat next time.</>
    ) : (
      <>
        of your <b className="num">{of}</b> runs
      </>
    );
  const headline = first ? "Your first run" : kind === "runs" ? (rank === 1 ? "Your best run yet" : `Your ${ordinal(rank)} best run`) : rank === 1 ? "You're top of the board" : "Your place today";
  // The field: one pip per player (grouped when there are many). Pips you beat light up in turn.
  const PIPS = Math.min(of, 28);
  const youPip = of > 1 ? Math.round((1 - topShare) * (PIPS - 1)) : PIPS - 1;

  const body = (
    <>
      <div className={s.top}>
        <span className={s.headline}>{headline}</span>
        {of >= 5 && topShare <= 0.5 && !(kind === "runs" && rank > 1) && (
          <span className={s.badge} data-tier={tier} data-show={n === rank || undefined}>
            {rank <= 3 ? ["", "1st", "2nd", "3rd"][rank] : `Top ${topPct}%`}
          </span>
        )}
      </div>
      <div className={s.main}>
        <span className={`${s.rank} num`} data-tier={tier} data-landed={n === rank || undefined}>
          <span className={s.hash}>#</span>
          {shownN.toLocaleString("en-US")}
        </span>
        <span className={s.of}>{label}</span>
      </div>
      {!first && (
      <>
      <div className={s.field} aria-hidden style={{ ["--n" as string]: PIPS }}>
        {Array.from({ length: PIPS }, (_, i) => (
          <i key={i} data-on={(go && i < youPip) || undefined} data-you={i === youPip || undefined} style={{ transitionDelay: go ? `${(i / PIPS) * 900}ms` : "0ms" }} />
        ))}
        <span className={s.marker} style={{ left: go ? `${((youPip + 0.5) / PIPS) * 100}%` : `${(0.5 / PIPS) * 100}%` }} />
      </div>
      <div className={s.ends} aria-hidden>
        <span>Last</span>
        <span>First</span>
      </div>
      </>
      )}
      {source.pct && (
        <div className={s.pct} data-testid="percentile">
          Better than <b className="num">{source.pct.value}%</b> {source.pct.of}
        </div>
      )}
      <span className="sr-only">
        You placed {rank} {kind === "runs" ? `of your ${of} runs` : `of ${of}`}.
      </span>
    </>
  );

  return kind === "today" && source.daily ? (
    <Link href={`/leaderboards?board=games&game=${source.daily.gameId}`} className={s.card} data-tier={tier} data-testid="live-rank">
      {body}
    </Link>
  ) : (
    <div className={s.card} data-tier={tier} data-testid="rank-hero">
      {body}
    </div>
  );
}
