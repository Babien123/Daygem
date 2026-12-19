"use client";

import Link from "next/link";
import { GemImage } from "@/components/gem/GemImage";
import type { CollectedGem, Gem } from "@/platform/gems";
import s from "./GemSocket.module.css";

/**
 * The gem's socket under the deck: today's stone and one place for each game's shard. When all three
 * are in and the gem hasn't been put together yet, the whole card becomes the button that does it.
 */
export function GemSocket({
  gem,
  shards,
  landed = 0,
  collected,
  ready,
  onCollect,
  left,
}: {
  gem: Gem;
  shards: number;
  /** The place (1-3) a shard has just dropped into, for a short flash. */
  landed?: number;
  collected: CollectedGem | null;
  /** All shards are in and the gathering animation hasn't played yet. */
  ready: boolean;
  onCollect: () => void;
  left: number;
}) {
  const body = (
    <>
      <span className={s.art} data-lit={shards > 0 || undefined}>
        <GemImage gem={gem} shards={shards} size={58} flawless={!!collected?.flawless} alt={`${gem.name}, ${shards} of 3 shards`} />
      </span>
      <span className={s.text}>
        <b>{ready ? `Collect today's ${gem.name}` : collected ? `${collected.flawless ? "Flawless " : ""}${gem.name} collected` : `Today's ${gem.name}`}</b>
        <small>{ready ? "All three shards are in. Tap to put it together." : collected ? "In your collection" : shards === 0 ? "One shard for each game" : `${shards} of 3 shards · ${left} to go`}</small>
      </span>
      <span className={s.slots} aria-hidden>
        {[1, 2, 3].map((k) => (
          <i key={k} className="num" data-shard-slot={k} data-on={k <= shards || undefined} data-landed={k === landed || undefined}>
            {k <= shards ? <em /> : k}
          </i>
        ))}
      </span>
    </>
  );
  const common = { className: s.socket, style: { ["--glow" as string]: gem.glow }, "data-testid": "home-gem", "data-gem": gem.id, "data-collected": collected ? true : undefined, "data-ready": ready || undefined } as const;
  return ready ? (
    <button type="button" {...common} onClick={onCollect}>
      {body}
    </button>
  ) : (
    <Link href="/profile#gems" {...common}>
      {body}
    </Link>
  );
}
