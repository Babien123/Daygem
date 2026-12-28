/**
 * Computers: Space presses the page's main button (Play, Play again, the next daily game). Every
 * LightFace that isn't quiet marks its button with data-space-play, and so may anything else.
 */

/** Hitting Space on after a game ended must not start the next one: it takes a pause this long first. */
export const SPACE_PAUSE_MS = 1200;

export function listenForSpace(): () => void {
  let lastSpace = -Infinity;
  // After a click the pressed button keeps the focus, and Space would press it again. Someone who tabs
  // there with the keyboard means that button, so then the browser's own rule stands.
  let byPointer = true;
  const onPointer = () => {
    byPointer = true;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Tab") byPointer = false;
    if (e.key !== " " || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const paused = e.timeStamp - lastSpace >= SPACE_PAUSE_MS;
    lastSpace = e.timeStamp;
    if (e.defaultPrevented || e.repeat || document.documentElement.dataset.playing !== undefined) return;
    const on = e.target instanceof HTMLElement ? e.target : null;
    if (on?.isContentEditable || on?.closest("input, textarea, select, [role=slider], [role=dialog]")) return;
    if (document.querySelector("[aria-modal=true]")) return;
    const button = mainButton();
    if (!button) return;
    const focused = on?.closest<HTMLElement>("a, button, summary, [role=button]");
    if (focused && (focused === button || !byPointer)) return;
    e.preventDefault();
    if (paused) button.click();
  };
  window.addEventListener("pointerdown", onPointer, true);
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("pointerdown", onPointer, true);
    window.removeEventListener("keydown", onKey);
  };
}

/** The main button, when all of its height is on the screen. Scrolled away from it, Space scrolls as usual. */
function mainButton(): HTMLElement | null {
  for (const mark of document.querySelectorAll("[data-space-play]")) {
    const el = mark.closest<HTMLElement>("a, button");
    if (!el || el.closest("[inert]") || (el as HTMLButtonElement).disabled) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 0 && r.top >= 0 && r.bottom <= window.innerHeight && el.checkVisibility()) return el;
  }
  return null;
}
