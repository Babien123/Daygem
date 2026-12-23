"use client";

import { posterSrc } from "./Poster";

/**
 * A poster "opens": the tapped cover grows from where it sits until it fills the screen, the game's
 * page loads underneath, and the cover fades away over it. Returns false (and does nothing) when the
 * move should be a plain navigation: reduced motion, no element to grow from, or an old browser.
 */
export function openPoster(from: Element | null, gameId: string, go: () => void): boolean {
  if (typeof window === "undefined" || !from || typeof from.animate !== "function") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const r = from.getBoundingClientRect();
  if (r.width < 8 || r.height < 8) return false;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cover = document.createElement("div");
  cover.setAttribute("aria-hidden", "true");
  cover.style.cssText = `position:fixed;z-index:1000;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:22px;overflow:hidden;pointer-events:none;will-change:transform,opacity;transform-origin:0 0;background:#101117;box-shadow:0 40px 90px -20px rgba(0,0,0,.8)`;
  const img = document.createElement("img");
  // The picture the tapped cover already shows is in memory; the large one sharpens it as it grows.
  img.src = posterSrc(gameId, true);
  img.alt = "";
  img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
  cover.appendChild(img);
  document.body.appendChild(cover);
  // Grow until the cover is at least as big as the screen, centred on it.
  const k = Math.max(vw / r.width, vh / r.height);
  const dx = (vw - r.width * k) / 2 - r.left;
  const dy = (vh - r.height * k) / 2 - r.top;
  const grow = cover.animate([{ transform: "none", borderRadius: "22px" }, { transform: `translate(${dx}px, ${dy}px) scale(${k})`, borderRadius: "0px" }], { duration: 420, easing: "cubic-bezier(0.3, 0.9, 0.3, 1)", fill: "forwards" });
  const from0 = window.location.pathname + window.location.search;
  let gone = false;
  const leave = () => {
    if (gone) return;
    gone = true;
    cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, easing: "ease-out", fill: "forwards" }).onfinish = () => cover.remove();
  };
  // Navigate at once (the page loads while the cover grows) and lift the cover once the new page is in.
  go();
  const started = performance.now();
  const watch = () => {
    const moved = window.location.pathname + window.location.search !== from0;
    const t = performance.now() - started;
    if ((moved && t > 430) || t > 4000) return leave();
    window.requestAnimationFrame(watch);
  };
  grow.onfinish = () => window.requestAnimationFrame(watch);
  return true;
}
