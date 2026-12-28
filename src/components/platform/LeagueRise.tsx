"use client";

import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { applyLeagueLight, LEAGUE_LIGHT } from "@/components/console/league-light";
import { LeagueGem } from "@/components/gem/LeagueGem";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { GEMS } from "@/platform/gem-list";
import { TIERS } from "@/platform/league";
import type { MoveNews } from "@/platform/league-news";
import { shareLink } from "@/platform/config";
import { usePlayer } from "@/platform/hooks";
import { leagueCardBlob, leagueShareText } from "@/platform/league-card-image";
import { buzz, sfx } from "@/platform/sfx";
import { ShareSheet } from "./ShareSheet";
import s from "./LeagueRise.module.css";

/** When the old stone bursts and the new league's colour floods the screen (LeagueRise.module.css has the same time). */
const BURST_MS = 1250;
const SPARKS = 18;

const light = (tier: number) => {
  const [a, b, floor] = LEAGUE_LIGHT[tier]!;
  return { ["--a" as string]: a, ["--b" as string]: b, ["--floor" as string]: floor };
};

/**
 * You moved up a league: the whole screen. It starts in your old league's light with its stone, which draws
 * itself together and bursts; the new league's colour spreads from there over everything and its stone lands
 * in the middle. A tap skips to the end. Only transforms and opacity move, so slow phones keep up.
 */
export function LeagueRise({ news, period, onLeagues, onClose, onGone }: { news: MoveNews; period: "week" | "month"; onLeagues: boolean; onClose: () => void; onGone: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [skipped, setSkipped] = useState(false);
  const [leaving, setLeaving] = useState(false);
  // The page gets a moment to appear first, and an open dialog is never covered.
  useEffect(() => {
    let id = 0;
    const tryOpen = () => {
      if (document.querySelector('[aria-modal="true"]')) id = window.setTimeout(tryOpen, 1500);
      else setOpen(true);
    };
    id = window.setTimeout(tryOpen, 600);
    return () => window.clearTimeout(id);
  }, []);
  if (!open) return null;
  const leave = (then?: () => void) => {
    if (leaving) return;
    setLeaving(true);
    onClose();
    then?.();
    window.setTimeout(onGone, 320);
  };
  return createPortal(
    <Moment
      news={news}
      period={period}
      onLeagues={onLeagues}
      skipped={skipped}
      leaving={leaving}
      skip={() => setSkipped(true)}
      leave={() => leave()}
      seeGroup={() => leave(() => router.push("/leagues"))}
    />,
    document.body,
  );
}

function Moment({
  news,
  period,
  onLeagues,
  skipped,
  leaving,
  skip,
  leave,
  seeGroup,
}: {
  news: MoveNews;
  period: "week" | "month";
  onLeagues: boolean;
  skipped: boolean;
  leaving: boolean;
  skip: () => void;
  leave: () => void;
  seeGroup: () => void;
}) {
  const player = usePlayer();
  const [sharing, setSharing] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useFocusTrap(root);
  // The flood lies behind the words, so it can't sit in the stone's own box: tell it where the stone is.
  useLayoutEffect(() => {
    const r = stage.current!.getBoundingClientRect();
    root.current!.style.setProperty("--y", `${Math.round(r.top + r.height / 2)}px`);
  }, []);
  const to = news.toTier;
  const from = to - 1;
  const card = { tier: to, rank: news.rank, period, name: player.name, link: shareLink("/") };
  const top = to === TIERS.length - 1;

  useEffect(() => {
    root.current?.focus({ preventScroll: true });
    // The You pages behind are in the new colours when this closes, and its own buttons use them too.
    applyLeagueLight(to);
  }, [to]);
  useEffect(() => {
    if (skipped) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const at = calm ? 0 : BURST_MS;
    const a = window.setTimeout(() => {
      sfx.levelUp();
      buzz([20, 40, 60]);
    }, at);
    const b = window.setTimeout(() => sfx.sparkle(), at + 350);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [skipped]);
  const leaveNow = useRef(leave);
  useEffect(() => {
    leaveNow.current = leave;
  });
  useEffect(() => {
    if (sharing) return; // the share sheet on top handles the keys
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && leaveNow.current();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sharing]);

  return (
    <div
      ref={root}
      className={`${s.rise} you`}
      data-skip={skipped || undefined}
      data-leaving={leaving || undefined}
      role="dialog"
      aria-modal="true"
      aria-label={`You moved up to ${news.to}`}
      tabIndex={-1}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("a, button")) skip();
      }}
      data-testid="league-rise"
    >
      <div className={s.room} style={light(from)} aria-hidden />
      <div className={s.flood} style={light(to)} aria-hidden />
      <div className={`${s.room} ${s.newRoom}`} style={light(to)} aria-hidden />

      <div className={s.inner}>
        <div ref={stage} className={s.stage} style={light(to)} aria-hidden>
          <span className={s.rays}>
            <i />
          </span>
          <span className={s.halo} />
          <span className={s.old}>
            <LeagueGem tier={from} size={200} />
          </span>
          <span className={s.sparks}>
            {Array.from({ length: SPARKS }, (_, i) => (
              <i key={i} style={{ ["--turn" as string]: `${(360 / SPARKS) * i + (i % 3) * 5}deg`, ["--far" as string]: `${-130 - ((i * 47) % 90)}px` }} data-b={i % 2 || undefined} />
            ))}
          </span>
          <span className={s.new}>
            <LeagueGem tier={to} size={290} />
          </span>
        </div>

        <div className={s.wordBox}>
          <div className={s.before} aria-hidden>
          <span className={s.kicker}>Last {period}</span>
          <div className={s.title}>{news.from} league</div>
        </div>
        <div className={s.words}>
          <span className={s.kicker}>You moved up</span>
          <h2 className={s.title}>{news.to} league</h2>
          <p className={s.line}>
            {news.rank && (
              <span>
                You finished #{news.rank} in {news.from} last {period}.
              </span>
            )}
            <span>{top ? "Welcome to the top tier." : `Finish top five again to reach ${TIERS[to + 1]}.`}</span>
          </p>
        </div>
        </div>

        <ol className={s.ladder} aria-label={`League ${to + 1} of ${TIERS.length}`}>
          {GEMS.map((g, i) => (
            <li key={g.id} data-reached={i <= to || undefined} data-here={i === to || undefined}>
              <LeagueGem tier={i} size={36} />
            </li>
          ))}
        </ol>

        <div className={s.actions}>
          <Button variant="primary" size="lg" onClick={onLeagues ? leave : seeGroup} data-testid="league-rise-group">
            {onLeagues ? "Meet your new group" : "See your new group"}
          </Button>
          <div className={s.row}>
            <button type="button" className={s.share} onClick={() => setSharing(true)} data-testid="league-rise-share">
              Share
            </button>
            {!onLeagues && (
              <button type="button" className={s.later} onClick={leave} data-testid="league-rise-close">
                Continue
              </button>
            )}
          </div>
        </div>
      </div>
      {sharing && (
        <ShareSheet
          text={leagueShareText(card)}
          draw={() => leagueCardBlob(card)}
          fileName={`daygem-${news.to.toLowerCase()}-league`}
          heading="Share your new league"
          alt={`${news.to} league, with its stone and your place`}
          hint="The picture shows your new league, your place last time and your name."
          tall
          lit
          onClose={() => setSharing(false)}
        />
      )}
    </div>
  );
}
