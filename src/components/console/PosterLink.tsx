"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps, MouseEvent } from "react";
import { buzz, sfx } from "@/platform/sfx";
import { openPoster } from "./open-poster";

/**
 * A link into a game whose poster opens to fill the screen on the way. The cover grows from the
 * element marked `data-poster-from` inside the link (or the link itself). `from` names another
 * element to grow from, for a button that sits beside its poster.
 */
export function PosterLink({ gameId, from, onClick, ...rest }: ComponentProps<typeof Link> & { gameId: string; from?: () => Element | null }) {
  const router = useRouter();
  const click = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const el = from ? from() : (e.currentTarget.querySelector("[data-poster-from]") ?? e.currentTarget);
    const href = typeof rest.href === "string" ? rest.href : null;
    if (!href) return;
    // A short sound and a tick in the hand as the poster opens.
    sfx.whoosh();
    buzz(12);
    if (openPoster(el, gameId, () => router.push(href))) e.preventDefault();
  };
  return <Link {...rest} onClick={click} />;
}
