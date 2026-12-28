"use client";

import Link from "next/link";
import { CategoryChips } from "@/components/platform/CategoryChips";
import { Poster } from "@/components/console/Poster";
import { LightFace, lightHost, PlayMark } from "@/components/console/LightFace";
import { useAmbient, useBright } from "@/components/console/ambient";
import { CategoryProgress } from "@/components/platform/CategoryProgress";
import { GameCard } from "@/components/platform/GameCard";
import { Button } from "@/components/ui/Button";
import { CategoryPicture, categoryPaint } from "@/components/ui/CategoryPicture";
import { EmptyState } from "@/components/ui/EmptyState";
import { LIVE_GAMES } from "@/games/registry";
import { CATEGORIES } from "@/platform/categories";
import { sortByPlays } from "@/platform/popularity";
import { usePlayStats } from "@/platform/popularity-store";
import type { CategoryId } from "@/platform/types";
import s from "./CategoryView.module.css";

/** A category's own landing page: a hero made of its games' covers, what it trains, then every game as a big card, most played first. */
export function CategoryView({ id }: { id: string }) {
  const { counts } = usePlayStats();
  const cat = CATEGORIES.find((c) => c.id === id);
  const lead = cat ? sortByPlays(LIVE_GAMES.filter((g) => g.category === cat.id), counts)[0] : undefined;
  useAmbient(lead?.id ?? null);
  useBright(true);
  if (!cat) {
    return (
      <div className="page">
        <EmptyState title="No such category" body="It may have been renamed." action={<Button href="/explore">See all games</Button>} />
      </div>
    );
  }
  // Most played first; games nobody has played yet keep the library order.
  const games = sortByPlays(
    LIVE_GAMES.filter((g) => g.category === cat.id),
    counts,
  );
  const minutes = Math.round(games.reduce((t, g) => t + g.durationSec, 0) / 60);
  const first = games[0];
  // Fanned covers for the hero, the middle one on top.
  const fan = games.slice(0, 5);
  const mid = (fan.length - 1) / 2;

  return (
    <div className="page wide" style={{ ...categoryPaint(cat.id as CategoryId), ["--tint" as string]: `var(--cat-${cat.id})` }}>
      <section className={s.hero} data-testid="category-hero">
        <div className={s.copy}>
          <Link href="/explore" className={s.back}>
            All games
          </Link>
          <span className={s.eyebrow}>
            <CategoryPicture id={cat.id as CategoryId} size={26} /> {games.length} games
          </span>
          <h1 className={s.title}>{cat.label}</h1>
          <p className={s.tagline}>{cat.tagline}</p>
          <p className={s.desc}>{cat.description}</p>
          <ul className={s.trains} aria-label="What it trains">
            {cat.trains.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <div className={s.actions}>
            {first && (
              <Button href={`/play/${first.id}?mode=practice`} variant="primary" size="lg" className={`${s.start} ${lightHost}`}>
                <LightFace>
                  <span className={s.startText}>Start with {first.title}</span> <PlayMark />
                </LightFace>
              </Button>
            )}
            <span className={s.facts}>
              About {minutes} min to play them all
            </span>
          </div>
        </div>
        <div className={s.fan} aria-hidden>
          {fan.map((g, i) => {
            const off = i - mid;
            return (
              <div
                key={g.id}
                className={s.fanCard}
                style={{ ["--x" as string]: `${off * 30}%`, ["--r" as string]: `${off * 7}deg`, ["--y" as string]: `${Math.abs(off) * 6}%`, zIndex: 10 - Math.round(Math.abs(off) * 2), animationDelay: `${120 + i * 70}ms` }}
              >
                <Poster id={g.id} fill eager />
              </div>
            );
          })}
        </div>
      </section>

      <section className={s.games}>
        <div className={s.gamesHead}>
          <h2 className={s.h2}>The {games.length} games</h2>
          <CategoryProgress ids={games.map((g) => g.id)} />
        </div>
        <div className={s.grid}>
          {games.map((g) => (
            <GameCard key={g.id} game={g} showBest />
          ))}
        </div>
      </section>

      <section className={s.others}>
        <h2 className={s.h2}>Other categories</h2>
        <CategoryChips linkTo="page" active={cat.id as CategoryId} />
      </section>
    </div>
  );
}
