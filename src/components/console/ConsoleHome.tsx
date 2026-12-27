"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { StayCard } from "@/components/app/StayCard";
import { GemImage } from "@/components/gem/GemImage";
import { Countdown } from "@/components/platform/Countdown";
import { GameCard } from "@/components/platform/GameCard";
import { LeagueMoveNotice } from "@/components/platform/LeagueNews";
import { StreakRescue } from "@/components/platform/StreakRescue";
import { HOME_PICKS, LIVE_GAMES } from "@/games/registry";
import { categoryById } from "@/platform/categories";
import { useDayRanks, type KnownRank } from "@/platform/day-ranks";
import { todaysGem } from "@/platform/gems";
import { usePhone } from "@/components/mobile/usePhone";
import { useResults } from "@/platform/hooks";
import { useStreak } from "@/platform/useSocial";
import { usePlayStats } from "@/platform/popularity-store";
import { trendingGames } from "@/platform/popularity";
import { ordinal } from "@/platform/rank";
import { recentlyPlayed } from "@/platform/recent";
import { bestScore } from "@/platform/results-store";
import { hasSeen } from "@/platform/seen";
import type { PlayableGame } from "@/platform/types";
import { useDaily } from "@/platform/useDaily";
import { usePane } from "@/components/swipe/pager-store";
import { PlaceBadge } from "./PlaceBadge";
import { HomeLeague } from "./HomeLeague";
import { Poster } from "./Poster";
import { PosterLink } from "./PosterLink";
import { useAmbient } from "./ambient";
import { CIcon } from "./icons";
import s from "./ConsoleHome.module.css";

/**
 * Where the row of big covers rests for a cover: on phones the cover sits in the middle, on wide screens
 * at the row's left edge (the name and Play are to its left, the next covers to its right).
 */
const WIDE = "(min-width: 761px)";
/** The popular wall: 12 on a phone (4 rows of 3); wide screens show two full rows of however many fit. */
const POPULAR_MAX = 40;

function restOf(box: HTMLElement, el: HTMLElement): number {
  if (window.matchMedia(WIDE).matches) return el.offsetLeft - parseFloat(getComputedStyle(box).scrollPaddingLeft || "0");
  return el.offsetLeft + el.offsetWidth / 2 - box.clientWidth / 2;
}

const GemMoment = dynamic(() => import("@/components/gem/GemMoment").then((m) => m.GemMoment), { ssr: false });

type Group = "today" | "recent" | "popular";
const GROUP_LABEL: Record<Group, string> = { today: "Today's three", recent: "Played recently", popular: "Popular" };

interface Item {
  game: PlayableGame;
  group: Group;
  /** 1-3 for today's games. */
  slot?: number;
  done?: boolean;
  score?: number;
}

const minutes = (g: PlayableGame) => {
  const m = Math.round(g.durationSec / 60) || 1;
  return `${m} minute${m === 1 ? "" : "s"}`;
};

/**
 * The home screen: one game in focus, big, lighting the whole page, with one Play button. Under it a
 * row of every game worth picking right now: today's three first, then what you played, then what's
 * popular. Swipe the big cover or tap a small one to change the game in focus.
 */
export function ConsoleHome({ guess }: { /** The server's guess at the game in focus: its cover is shown before the scripts have run. */ guess?: string }) {
  const router = useRouter();
  const daily = useDaily();
  const results = useResults();
  const stats = usePlayStats();
  const puzzle = daily?.puzzle;
  const gemInfo = useMemo(() => (puzzle !== undefined ? todaysGem(results, puzzle) : null), [results, puzzle]);

  const items = useMemo<Item[]>(() => {
    if (!daily) return [];
    const out: Item[] = [];
    const used = new Set<string>();
    for (const slot of daily.slots) {
      if (!slot.game || slot.game.status !== "live") continue;
      out.push({ game: slot.game, group: "today", slot: slot.index + 1, done: slot.state === "done", score: slot.result?.score });
      used.add(slot.game.id);
    }
    const byId = new Map(LIVE_GAMES.map((g) => [g.id, g]));
    for (const id of recentlyPlayed(results, 12)) {
      const g = byId.get(id);
      if (!g || used.has(id)) continue;
      out.push({ game: g, group: "recent" });
      used.add(id);
      if (out.filter((x) => x.group === "recent").length >= 4) break;
    }
    for (const g of trendingGames(LIVE_GAMES, stats.trend, HOME_PICKS, 16, stats.ratings)) {
      if (used.has(g.id)) continue;
      out.push({ game: g, group: "popular" });
      used.add(g.id);
      if (out.filter((x) => x.group !== "today").length >= 9) break;
    }
    return out;
  }, [daily, results, stats]);

  // Under the first screen: the twelve most played, as a wall.
  const phone = usePhone();
  const inPane = usePane() !== null;
  // A streak that today's play keeps alive (or yesterday's catch-up saves): the Play button beats harder.
  const streak = useStreak();
  const streakAtStake = !!streak && (streak.atRisk || !!streak.rescue);
  const popular = useMemo(() => trendingGames(LIVE_GAMES, stats.trend, HOME_PICKS, POPULAR_MAX, stats.ratings), [stats]);

  const doneIds = useMemo(() => items.filter((x) => x.group === "today" && x.done).map((x) => x.game.id), [items]);
  const ranks = useDayRanks(puzzle, doneIds);

  // Which game is in focus. Starts on the next of today's three; once the day is done, on the first other game.
  const [focusId, setFocusId] = useState<string | null>(null);
  const startId = useMemo(() => {
    const next = items.find((x) => x.group === "today" && !x.done) ?? items.find((x) => x.group !== "today") ?? items[0];
    return next?.game.id ?? null;
  }, [items]);
  const focus = items.find((x) => x.game.id === focusId) ?? items.find((x) => x.game.id === startId) ?? null;
  const focusIndex = focus ? items.indexOf(focus) : -1;
  useAmbient(focus?.game.id);

  // The big covers are a sideways scroller that snaps; the one in the middle is the game in focus.
  const stage = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  const travel = useRef(0);
  const wanted = useRef<string | null>(null);
  const centre = useCallback((id: string, smooth: boolean) => {
    const box = stage.current;
    const el = box?.querySelector<HTMLElement>(`[data-game="${id}"]`);
    if (!el || !box) return;
    const target = () => restOf(box, el);
    cancelAnimationFrame(travel.current);
    if (!smooth || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      box.scrollLeft = target();
      return;
    }
    // The row is moved by hand, frame by frame, with snapping off: the browser's own smooth scroll is
    // dropped whenever the layout changes on the way (a longer title makes the covers a little smaller).
    box.style.scrollSnapType = "none";
    // A far trip starts one cover away from the goal, so the covers in between are never drawn in passing.
    const gap = target() - box.scrollLeft;
    const hop = el.offsetWidth * 1.1;
    if (Math.abs(gap) > hop * 1.5) box.scrollLeft = target() - Math.sign(gap) * hop;
    const from = box.scrollLeft;
    const t0 = performance.now();
    const ms = 480;
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      box.scrollLeft = from + (target() - from) * e;
      if (k < 1) travel.current = requestAnimationFrame(step);
      else {
        box.style.scrollSnapType = "";
        wanted.current = null;
      }
    };
    travel.current = requestAnimationFrame(step);
  }, []);
  useEffect(() => () => cancelAnimationFrame(travel.current), []);
  useEffect(() => {
    if (settled.current || !startId) return;
    centre(startId, false);
    settled.current = true;
  }, [startId, centre]);
  useEffect(() => {
    const box = stage.current;
    if (!box) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      let best: string | null = null;
      let dist = Infinity;
      for (const el of box.querySelectorAll<HTMLElement>("[data-game]")) {
        const d = Math.abs(restOf(box, el) - box.scrollLeft);
        if (d < dist) {
          dist = d;
          best = el.dataset.game ?? null;
        }
      }
      // While the row is travelling to a game that was picked, the ones it passes don't take the focus.
      if (best && settled.current && !wanted.current) setFocusId(best);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read);
    };
    box.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      box.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [items.length]);

  // A picked game takes the focus at once; the row then travels to it, once the layout has the new focus.
  const pick = (id: string) => {
    wanted.current = id;
    // Already in focus (the row was dragged a little off it): just glide back.
    if (id === focusId) centre(id, true);
    else setFocusId(id);
  };
  useLayoutEffect(() => {
    if (focusId && wanted.current === focusId) centre(focusId, true);
  }, [focusId, centre]);
  const hrefOf = (it: Item) => (it.group === "today" ? `/play/${it.game.id}?mode=daily` : `/play/${it.game.id}`);

  // Keyboard on wide screens: arrows change the game, Enter plays it.
  useEffect(() => {
    if (inPane) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select, [role=dialog]") || t.isContentEditable)) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const next = items[focusIndex + (e.key === "ArrowRight" ? 1 : -1)];
        if (next && next.group === "today") {
          e.preventDefault();
          pick(next.game.id);
        }
      } else if (e.key === "Enter" && focus && !(t && t.closest("a, button"))) {
        router.push(hrefOf(focus));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // The gem is put together once: here, if the results screen didn't get to it first.
  const allDone = !!daily && daily.playableCount > 0 && daily.completed === daily.playableCount;
  const [fusedSeen, setFusedSeen] = useState(true);
  const [moment, setMoment] = useState(false);
  useEffect(() => {
    if (puzzle !== undefined) setFusedSeen(hasSeen(puzzle, "fused", 3));
  }, [puzzle, allDone]);

  if (!daily || !gemInfo || !focus) {
    return (
      <div className={s.home} aria-busy>
        <div className={s.todayHead}>
          <b>Today&apos;s three</b>
        </div>
        <div className={s.stage}>
          <div className={s.slide} data-today data-focus>
            <span className={`${s.art} ${s.ghost}`}>{guess && <Poster id={guess} priority fill large />}</span>
            <span className={s.cap} />
          </div>
          {[1, 2].map((i) => (
            <div key={i} className={`${s.slide} ${s.spare}`} data-today>
              <span className={`${s.art} ${s.ghost}`} />
              <span className={s.cap} />
            </div>
          ))}
        </div>
        <div className={s.rail} />
        <div className={s.focus}>
          <div className={`skeleton ${s.skelTitle}`} />
        </div>
        <div className={s.actions}>
          <div className={`skeleton ${s.skelBtn}`} />
        </div>
      </div>
    );
  }

  const { gem, collected } = gemInfo;
  const shards = collected ? 3 : daily.completed;
  const ready = allDone && !!collected && !fusedSeen;
  const g = focus.game;
  const rank: KnownRank | undefined = focus.group === "today" && focus.done ? ranks[g.id] : undefined;
  const best = focus.group === "today" ? null : bestScore(results, g.id);
  const left = daily.playableCount - daily.completed;

  const groups = (["today", "recent", "popular"] as const).map((k) => ({ k, list: items.filter((x) => x.group === k) })).filter((x) => x.list.length > 0);

  return (
    <>
    {/* Yesterday was missed and can still be caught up: said first. */}
    <div className={s.stay}>
      <StreakRescue lostOnly />
    </div>
    <div className={s.home} data-testid="today-hero">
      <LeagueMoveNotice />

      <div className={s.todayHead}>
        <b>Today&apos;s three</b>
        {allDone ? (
          <span data-testid="day-summary">
            All done · new three in <Countdown />
          </span>
        ) : (
          <span>
            {daily.completed} of {daily.playableCount} played
          </span>
        )}
      </div>

      <div className={s.stage} ref={stage} aria-label="Games" role="group">
        {items.map((it, i) => {
          const on = it === focus;
          return (
            <PosterLink
              key={it.game.id}
              gameId={it.game.id}
              href={hrefOf(it)}
              className={s.slide}
              data-game={it.game.id}
              data-today={it.group === "today" || undefined}
              data-focus={on || undefined}
              data-todo={(it.group === "today" && !it.done) || undefined}
              aria-label={on ? `Play ${it.game.title}` : it.game.title}
              tabIndex={on ? 0 : -1}
              onClick={(e) => {
                // A cover at the side comes to the middle first; the one in the middle starts the game.
                if (!on) {
                  e.preventDefault();
                  pick(it.game.id);
                }
              }}
            >
              <span className={s.art} data-poster-from>
                {/* The cover in focus loads first; its neighbours right after; the rest when they come near. */}
                <Poster id={it.game.id} priority={on} eager={it.group === "today" || Math.abs(i - focusIndex) <= 1} fill large />
                <span className={s.sheen} aria-hidden />
                {it.group !== "today" && <PlaceBadge gameId={it.game.id} />}
                {it.group === "today" && (
                  <span className={s.tag}>
                    {it.done ? (
                      <>
                        <CIcon name="check" size={15} /> Done{ranks[it.game.id] ? ` · ${ordinal(ranks[it.game.id]!.rank)} of ${ranks[it.game.id]!.players.toLocaleString("en-US")}` : ""}
                      </>
                    ) : (
                      <>Game {it.slot} of 3</>
                    )}
                  </span>
                )}
                {it.slot && <span className={s.num}>{it.slot}</span>}
                {it.done && (
                  <span className={s.done}>
                    <CIcon name="check" size={15} />
                  </span>
                )}
              </span>
              {/* Phones: the name under the cover. */}
              <span className={s.cap}>
                <b>{it.game.title}</b>
                <i>{it.done && ranks[it.game.id] ? `${ordinal(ranks[it.game.id]!.rank)} of ${ranks[it.game.id]!.players.toLocaleString("en-US")}` : it.done && it.score !== undefined ? `${it.score.toLocaleString("en-US")} points` : categoryById(it.game.category).label}</i>
              </span>
            </PosterLink>
          );
        })}
      </div>

      <div className={s.rail} data-testid="home-rail">
        {groups.map(({ k, list }) => (
          <div key={k} className={s.group} data-k={k}>
            <p>{GROUP_LABEL[k]}</p>
            <div>
              {list.map((it) => (
                <button key={it.game.id} type="button" className={s.tile} data-sel={it === focus || undefined} onClick={() => pick(it.game.id)} aria-label={it.game.title} aria-pressed={it === focus}>
                  <Poster id={it.game.id} fill />
                  {!it.slot && <PlaceBadge gameId={it.game.id} small />}
                  {it.slot && <span className={s.num}>{it.slot}</span>}
                  {it.done && (
                    <span className={s.done}>
                      <CIcon name="check" size={15} />
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ))}
        <Link href="/explore" className={s.all}>
          <CIcon name="games" size={22} />
          <span>All {LIVE_GAMES.length}</span>
        </Link>
      </div>

      <div className={s.focus} key={g.id}>
        {focus.group === "today" && <p className={s.kicker}>{focus.done ? "Today's three · done" : `Today's three · game ${focus.slot} of 3`}</p>}
        <h1>{g.title}</h1>
        <p className={s.tagline}>{g.tagline}</p>
        <p className={s.meta}>
          {categoryById(g.category).label} <i>·</i> {minutes(g)}
          {rank ? (
            <>
              {" "}
              <i>·</i> You are <b>{ordinal(rank.rank)}</b> of {rank.players.toLocaleString("en-US")} today
            </>
          ) : focus.done && focus.score !== undefined ? (
            <>
              {" "}
              <i>·</i> <b className="num">{focus.score.toLocaleString("en-US")}</b> points today
            </>
          ) : best !== null ? (
            <>
              {" "}
              <i>·</i> Your best <b className="num">{best.toLocaleString("en-US")}</b>
            </>
          ) : null}
        </p>
      </div>

      <div className={s.actions}>
        <PosterLink gameId={g.id} from={() => stage.current?.querySelector("[data-focus] [data-poster-from]") ?? null} href={hrefOf(focus)} className={s.play} data-testid="home-play" data-urgent={streakAtStake || undefined}>
          <span className={s.playArt} aria-hidden>
            <Poster id={g.id} fill />
          </span>
          <span className={s.playText}>
            {focus.done ? "Play again" : "Play"}
            <span className={s.playName}> {g.title}</span>
          </span>
          <span className={s.playGo} aria-hidden>
            <CIcon name={focus.done ? "again" : "play"} size={20} />
          </span>
        </PosterLink>
        {ready ? (
          <button type="button" className={s.gem} data-testid="home-gem" data-ready data-gem={gem.id} data-collected onClick={() => setMoment(true)} style={{ ["--glow" as string]: gem.glow }}>
            <GemImage gem={gem} shards={3} size={40} />
            <span>
              <b>Collect today&apos;s {gem.name}</b> All three pieces are in
            </span>
            <CIcon name="chev" size={18} />
          </button>
        ) : (
          <Link href="/profile#gems" className={s.gem} data-testid="home-gem" data-gem={gem.id} data-collected={collected ? true : undefined} style={{ ["--glow" as string]: gem.glow }}>
            <GemImage gem={gem} shards={shards} size={40} alt={`${gem.name}, ${shards} of 3 pieces`} />
            {collected ? (
              <span>
                <b>{gem.name} collected</b> New three in <Countdown />
              </span>
            ) : (
              <span>
                <b>Today&apos;s gem: {gem.name}</b> {shards === 0 ? "Play today's three to win it" : `${shards} of 3 pieces, ${left} to go`}
              </span>
            )}
            <span className={s.pips} aria-hidden>
              {[0, 1, 2].map((i) => (
                <i key={i} data-on={i < shards || undefined} />
              ))}
            </span>
          </Link>
        )}
      </div>

      {/* Outside the page: on phones the page is a layer of its own, which can be swiped aside. */}
      {moment && collected && createPortal(
        <GemMoment
          gem={gem}
          puzzle={daily.puzzle}
          flawless={collected.flawless}
          onClose={() => {
            setMoment(false);
            setFusedSeen(true);
          }}
        />,
        document.body,
      )}
      <HomeLeague />
    </div>
    {allDone && (
      <div className={s.stay}>
        <StayCard nudge />
      </div>
    )}
    <section className={s.popular} aria-label="Most popular" data-testid="home-popular">
      <div className={s.popHead}>
        <h2>Most popular</h2>
        <span>This month</span>
      </div>
      <div className={s.popGrid}>
        {(phone ? popular.slice(0, 12) : popular).map((p) => (
          <div key={p.id} className={s.popTile}>
            <GameCard game={p} bare={phone} />
            <b>{p.title}</b>
            <i>{categoryById(p.category).label}</i>
          </div>
        ))}
      </div>
      <Link href="/explore" className={s.allGames} data-testid="home-all-games">
        <CIcon name="games" size={20} />
        All {LIVE_GAMES.length} games
        <CIcon name="chev" size={18} />
      </Link>
    </section>
    </>
  );
}
