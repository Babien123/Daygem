"use client";

import { coversMove } from "@/platform/motion";
import { glowSrc, posterSrc } from "./Poster";

/**
 * A poster "opens" like a card being turned: the tapped cover lifts off, turns over as it comes towards
 * you, and its back is the game's own light (its tiny glow picture, soft by nature, so nothing is ever
 * pixelated). The back grows until it is the whole screen, the game's start screen loads underneath, and
 * the light fades away over it. Returns false (and does nothing) when the move should be a plain
 * navigation: covers standing still (motion.ts), no element to start from, or an old browser.
 */
export function openPoster(from: Element | null, gameId: string, go: () => void): boolean {
  if (typeof window === "undefined" || !from || typeof from.animate !== "function") return false;
  if (!coversMove()) return false;
  const r = from.getBoundingClientRect();
  if (r.width < 8 || r.height < 8) return false;
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // The room dims a little behind the card.
  const veil = document.createElement("div");
  veil.setAttribute("aria-hidden", "true");
  veil.style.cssText = "position:fixed;z-index:999;inset:0;pointer-events:none;background:#0a0818;will-change:opacity";

  // The card: the cover on the front, the game's light on the back.
  const scene = document.createElement("div");
  scene.setAttribute("aria-hidden", "true");
  scene.style.cssText = `position:fixed;z-index:1000;inset:0;pointer-events:none;perspective:${Math.round(Math.max(vw, vh) * 1.4)}px;overflow:hidden`;
  const card = document.createElement("div");
  const radius = Math.round(Math.min(26, r.width * 0.12));
  card.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;transform-style:preserve-3d;will-change:transform`;
  const face = `position:absolute;inset:0;overflow:hidden;border-radius:${radius}px;backface-visibility:hidden;-webkit-backface-visibility:hidden;background:#141130`;
  const front = document.createElement("div");
  front.style.cssText = `${face};box-shadow:0 0 0 2px rgba(255,255,255,.9),0 30px 80px -10px rgba(0,0,0,.7)`;
  const img = document.createElement("img");
  // The picture the tapped cover already shows is in memory; the large one sharpens it.
  img.src = posterSrc(gameId, true);
  img.alt = "";
  img.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover";
  front.appendChild(img);
  const back = document.createElement("div");
  back.style.cssText = `${face};transform:rotateY(180deg)`;
  const glow = document.createElement("img");
  glow.src = glowSrc(gameId);
  glow.alt = "";
  // Blurred at the card's own small size (cheap), then the whole card is scaled up.
  glow.style.cssText = `position:absolute;left:-15%;top:-15%;width:130%;height:130%;object-fit:cover;filter:blur(${Math.max(6, Math.round(r.width * 0.09))}px) saturate(1.4)`;
  glow.onerror = () => glow.remove();
  back.appendChild(glow);
  card.append(front, back);
  scene.appendChild(card);
  document.body.append(veil, scene);

  // Turn over on the way to the middle of the screen, then grow until the back covers everything.
  const dx = vw / 2 - (r.left + r.width / 2);
  const dy = vh / 2 - (r.top + r.height / 2);
  const k = Math.max(vw / r.width, vh / r.height) * 1.12;
  const lift = Math.min(1.5, Math.max(1.1, 240 / r.width));
  veil.animate([{ opacity: 0 }, { opacity: 0.55 }], { duration: 260, easing: "ease-out", fill: "forwards" });
  const turn = card.animate(
    [
      { transform: "translate(0px, 0px) rotateY(0deg) scale(1)", easing: "cubic-bezier(0.3, 0, 0.6, 1)" },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 12}px) rotateY(90deg) scale(${lift})`, offset: 0.42, easing: "cubic-bezier(0.2, 0.6, 0.2, 1)" },
      { transform: `translate(${dx}px, ${dy}px) rotateY(180deg) scale(${k})` },
    ],
    { duration: 620, fill: "forwards" },
  );
  const from0 = window.location.pathname + window.location.search;
  let gone = false;
  const leave = () => {
    if (gone) return;
    gone = true;
    veil.remove();
    scene.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: "ease-out", fill: "forwards" }).onfinish = () => scene.remove();
  };
  // Navigate at once (the page loads while the card turns) and lift the light once the new page is in.
  go();
  const started = performance.now();
  const watch = () => {
    const moved = window.location.pathname + window.location.search !== from0;
    const t = performance.now() - started;
    if ((moved && t > 640) || t > 4000) return leave();
    window.requestAnimationFrame(watch);
  };
  turn.onfinish = () => window.requestAnimationFrame(watch);
  return true;
}
