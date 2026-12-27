"use client";

import { usePathname, useRouter } from "next/navigation";
import { lazy, Suspense, useDeferredValue, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { useAmbient } from "@/components/console/ambient";
import { usePhone } from "@/components/mobile/usePhone";
import { PanePath, setShownPage, tellPageDrag } from "./pager-store";
import { type Dir, direction, intent, isSwipePage, neighbour, rubber, settleMs, type SwipePage, tabOf, turns } from "./swipe";
import s from "./PagePager.module.css";

const LOAD: Record<SwipePage, () => Promise<{ default: ComponentType }>> = {
  "/": () => import("@/components/console/ConsoleHome").then((m) => ({ default: () => <m.ConsoleHome /> })),
  "/explore": () => import("@/views/ExploreView").then((m) => ({ default: () => <m.ExploreView /> })),
  "/profile": () => import("@/views/ProfilePageView").then((m) => ({ default: m.ProfilePageView })),
  "/leagues": () => import("@/views/LeaguesView").then((m) => ({ default: () => <m.LeaguesView /> })),
  "/leaderboards": () => import("@/views/LeaderboardsView").then((m) => ({ default: () => <m.LeaderboardsView /> })),
};
const VIEW = Object.fromEntries(Object.entries(LOAD).map(([path, load]) => [path, lazy(load)])) as unknown as Record<SwipePage, ComponentType>;

const EASE = "cubic-bezier(0.22, 0.9, 0.28, 1)";
/** The dark gap between two pages while they move. */
const GAP = 20;
/** The pages lie a little further back while they move, like cards being pushed along. */
const BACK = 0.07;

/** The page being pulled in. Drawn a moment after the finger starts, so the first movement is never late. */
function Pane({ path }: { path: SwipePage }) {
  const ready = useDeferredValue(true, false);
  const View = VIEW[path];
  return (
    <PanePath value={path}>
      {path !== "/" && <NoGameLight />}
      {ready && (
        <Suspense fallback={null}>
          <View />
        </Suspense>
      )}
    </PanePath>
  );
}

/** Only Home is lit by a game; the light starts to change as soon as another page comes in. */
function NoGameLight() {
  useAmbient(null);
  return null;
}

/** Can something under the finger scroll that way itself (a shelf of gems, a row of chips)? Then it does. */
function ownsSwipe(target: Element | null, dir: Dir): boolean {
  if (target?.closest("[role=dialog], [aria-modal=true], input[type=range], [role=slider], [contenteditable=true], textarea, select")) return true;
  for (let el = target; el && el !== document.body; el = el.parentElement) {
    const room = el.scrollWidth - el.clientWidth;
    if (room < 3 || !/auto|scroll/.test(getComputedStyle(el).overflowX)) continue;
    if (dir === 1 ? el.scrollLeft < room - 2 : el.scrollLeft > 2) return true;
  }
  return false;
}

const main = () => document.getElementById("main");
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Puts a page `x` px to the side, a little further back the further from the middle it is. */
function put(el: HTMLElement | null | undefined, x: number, ms = 0) {
  if (!el) return;
  const w = window.innerWidth;
  const scale = calm() ? 1 : 1 - BACK * Math.min(1, Math.abs(x) / w);
  el.style.transition = ms ? `transform ${ms}ms ${EASE}` : "none";
  el.style.transform = `translate3d(${x}px, 0, 0) scale(${scale})`;
}

/** The real page is as tall as its content: it must shrink towards the middle of what is on screen. */
function lift(el: HTMLElement | null) {
  if (!el) return;
  el.style.transformOrigin = `50% ${Math.round(window.innerHeight / 2 - el.getBoundingClientRect().top)}px`;
  el.style.willChange = "transform";
}
function settle(el: HTMLElement | null) {
  if (!el) return;
  for (const p of ["transition", "transform", "transform-origin", "will-change"]) el.style.removeProperty(p);
}

/**
 * Phones: the main pages lie side by side, and a sideways swipe turns to the next. The page beside is
 * the real thing, drawn as the finger starts and pulled in with it. When it has landed it stays on top
 * ("held") while the router loads the same page underneath, and then steps aside without a flicker. So a
 * turn never waits for the network, and quick swipes can follow on each other. A tapped tab slides the
 * same way, with a still picture of the old page going out.
 */
export function PagePager() {
  const pathname = usePathname();
  const router = useRouter();
  const phone = usePhone();
  const on = phone && isSwipePage(pathname);
  const [held, setHeld] = useState<SwipePage | null>(null);
  const [next, setNext] = useState<SwipePage | null>(null);
  const panes = useRef(new Map<string, HTMLDivElement>());
  const stage = useRef<HTMLDivElement>(null);

  // The gesture's handlers live as long as the page; they read the latest values here.
  const now = useRef({ pathname, held, router });
  useLayoutEffect(() => {
    now.current = { pathname, held, router };
  });
  /** True while a finger drags or a page is still moving. */
  const busy = useRef(false);
  /** The old page's picture, taken when a tab is tapped. */
  const still = useRef<{ el: HTMLElement; to: string; dir: Dir } | null>(null);
  const endSlide = useRef<(() => void) | null>(null);

  const release = () => {
    delete document.documentElement.dataset.swipeHold;
    setShownPage(null);
    flushSync(() => setHeld(null));
  };

  useEffect(() => {
    if (!phone) return;
    const root = document.documentElement;
    let start: { x: number; y: number; target: Element | null } | null = null;
    let drag: { dir: Dir; from: string; to: SwipePage | null; x0: number; dx: number; cur: HTMLElement | null } | null = null;
    let trail: { x: number; t: number }[] = [];
    let landing: (() => void) | null = null;
    let timer = 0;

    const reset = () => {
      tellPageDrag(null);
      settle(main());
      flushSync(() => setNext(null));
      busy.current = false;
    };

    const begin = (dir: Dir, x: number) => {
      landing?.();
      endSlide.current?.();
      // The real page is in place under the held one: use that.
      if (now.current.held && now.current.held === now.current.pathname) release();
      const from = now.current.held ?? now.current.pathname;
      const to = neighbour(from, dir);
      busy.current = true;
      if (to) {
        flushSync(() => setNext(to));
        now.current.router.prefetch(to);
      }
      const cur = now.current.held ? (panes.current.get(now.current.held) ?? null) : main();
      if (cur === main()) lift(cur);
      drag = { dir, from, to, x0: x, dx: 0, cur };
      move(x);
    };

    const move = (x: number) => {
      if (!drag) return;
      const w = window.innerWidth;
      const raw = x - drag.x0;
      // Back past the start: the page rests in the middle.
      const own = raw * -drag.dir > 0 ? raw : 0;
      drag.dx = drag.to ? Math.max(-w, Math.min(w, own)) : rubber(own, w);
      put(drag.cur, drag.dx);
      if (drag.to) {
        put(panes.current.get(drag.to), drag.dx + drag.dir * (w + GAP));
        tellPageDrag((-drag.dx / w) * Math.abs(tabOf(drag.to) - tabOf(drag.from as SwipePage)));
      }
    };

    const end = (cancelled: boolean) => {
      if (!drag) return;
      const { dir, to, dx, cur } = drag;
      drag = null;
      const w = window.innerWidth;
      const last = trail[trail.length - 1];
      const first = trail.find((p) => last && last.t - p.t < 90);
      const v = first && last && last.t > first.t && performance.now() - last.t < 80 ? (last.x - first.x) / (last.t - first.t) : 0;
      const turn = !!to && !cancelled && dx !== 0 && turns(dx, v, w);
      const ms = calm() ? 0 : settleMs(turn ? w - Math.abs(dx) : Math.abs(dx), v);
      put(cur, turn ? -dir * (w + GAP) : 0, ms);
      if (to) put(panes.current.get(to), turn ? 0 : dir * (w + GAP), ms);
      // The bar's light goes the rest of the way by itself.
      if (turn) setShownPage(to);
      tellPageDrag(null);
      landing = () => {
        landing = null;
        window.clearTimeout(timer);
        if (!turn) return reset();
        root.dataset.swipeHold = "wait";
        flushSync(() => {
          setHeld(to);
          setNext(null);
        });
        put(panes.current.get(to), 0);
        settle(main());
        window.scrollTo(0, 0);
        busy.current = false;
        now.current.router.push(to, { scroll: false });
      };
      timer = window.setTimeout(landing, ms + 20);
    };

    // A finger's events go to the element it first touched, even once that is gone from the page, and the
    // real page can be swapped in the middle of a swipe. So they are heard there, not on the document.
    let touched: EventTarget | null = null;
    const follow = (el: EventTarget | null) => {
      touched?.removeEventListener("touchmove", onMove as EventListener);
      touched?.removeEventListener("touchend", onEnd);
      touched?.removeEventListener("touchcancel", onCancel);
      touched = el;
      el?.addEventListener("touchmove", onMove as EventListener, { passive: false });
      el?.addEventListener("touchend", onEnd);
      el?.addEventListener("touchcancel", onCancel);
    };
    /** Tells the browser from the start that a move may be ours. */
    const mayTurn = () => {};

    const onStart = (e: TouchEvent) => {
      const t = e.touches[0];
      if (e.touches.length !== 1 || !t) {
        start = null;
        return end(true);
      }
      // The outermost edges belong to the phone's own back gesture.
      if (t.clientX < 18 || t.clientX > window.innerWidth - 18) return;
      if (!isSwipePage(now.current.held ?? now.current.pathname)) return;
      start = { x: t.clientX, y: t.clientY, target: e.target as Element | null };
      follow(e.target);
      trail = [];
    };
    const onMove = (e: TouchEvent) => {
      const t = e.touches[0];
      if (!t) return;
      if (start) {
        const dx = t.clientX - start.x;
        const what = intent(dx, t.clientY - start.y);
        if (!what) return;
        const dir: Dir = dx < 0 ? 1 : -1;
        const ours = what === "turn" && e.cancelable && !ownsSwipe(start.target, dir);
        start = null;
        if (!ours) return;
        e.preventDefault();
        begin(dir, t.clientX);
      } else if (drag) {
        if (e.cancelable) e.preventDefault();
        move(t.clientX);
      } else return;
      trail.push({ x: t.clientX, t: performance.now() });
      if (trail.length > 12) trail.shift();
    };
    const onEnd = () => {
      follow(null);
      start = null;
      end(false);
    };
    const onCancel = () => {
      follow(null);
      start = null;
      end(true);
    };

    // A tapped tab: keep a picture of this page to slide out when the new one is in.
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.origin !== window.location.origin || a.hash || a.search) return;
      landing?.();
      endSlide.current?.();
      still.current?.el.remove();
      still.current = null;
      if (now.current.held) release();
      const dir = direction(now.current.pathname, a.pathname);
      const page = main();
      if (!dir || !page || !stage.current || calm()) return;
      const el = document.createElement("div");
      el.className = s.still!;
      el.style.top = `${page.getBoundingClientRect().top}px`;
      el.style.visibility = "hidden";
      const copy = page.cloneNode(true) as HTMLElement;
      for (const x of [copy, ...copy.querySelectorAll<HTMLElement>("[id], [data-testid]")]) {
        x.removeAttribute("id");
        x.removeAttribute("data-testid");
      }
      for (const img of copy.querySelectorAll("img")) {
        img.loading = "eager";
        img.decoding = "sync";
      }
      el.append(copy);
      stage.current.append(el);
      still.current = { el, to: a.pathname, dir };
    };
    const onBack = () => {
      landing?.();
      if (now.current.held) release();
    };

    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", mayTurn, { passive: false });
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("touchstart", onStart);
      document.removeEventListener("touchmove", mayTurn);
      follow(null);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", onBack);
      window.clearTimeout(timer);
      drag = null;
      busy.current = false;
      tellPageDrag(null);
      setShownPage(null);
      settle(main());
      delete root.dataset.swipeHold;
      setNext(null);
      setHeld(null);
    };
  }, [phone]);

  useLayoutEffect(() => {
    if (!on) return;
    document.documentElement.dataset.swipe = "";
    return () => void delete document.documentElement.dataset.swipe;
  }, [on]);

  // The pages beside this one, fetched while nothing else is going on.
  useEffect(() => {
    if (!on) return;
    const id = window.setTimeout(() => {
      for (const d of [1, -1] as const) {
        const p = neighbour(pathname, d);
        if (p) void LOAD[p]().catch(() => null);
      }
    }, 1200);
    return () => window.clearTimeout(id);
  }, [on, pathname]);

  // Held: step aside once the real page is underneath and has its content (or when it is scrolled).
  useEffect(() => {
    if (!held) return;
    if (pathname !== held) {
      // The router never got there (no network?): show the page we really are on.
      const id = window.setTimeout(() => !busy.current && release(), 8000);
      return () => window.clearTimeout(id);
    }
    document.documentElement.dataset.swipeHold = "ready";
    const t0 = performance.now();
    const y0 = window.scrollY;
    let raf = 0;
    const look = () => {
      // Something still loading on both is no reason to wait.
      const loading = (el: Element | null | undefined) => !!el?.querySelector(".skeleton, [aria-busy=true]");
      const waiting = loading(main()) && !loading(panes.current.get(held)) && performance.now() - t0 < 1500 && Math.abs(window.scrollY - y0) < 3;
      if (!busy.current && !waiting) return release();
      raf = requestAnimationFrame(look);
    };
    raf = requestAnimationFrame(look);
    return () => cancelAnimationFrame(raf);
  }, [held, pathname]);

  // A tapped tab has arrived: the old page's picture goes out, the new page comes in.
  const before = useRef(pathname);
  useLayoutEffect(() => {
    if (before.current === pathname) return;
    before.current = pathname;
    const old = still.current;
    still.current = null;
    const page = main();
    if (!old || !page) return;
    if (old.to !== pathname) return old.el.remove();
    const w = window.innerWidth;
    window.scrollTo(0, 0);
    old.el.style.visibility = "";
    lift(old.el);
    lift(page);
    put(old.el, 0);
    put(page, old.dir * (w + GAP));
    busy.current = true;
    const ms = 320;
    // Two frames for the new page to be drawn once before it moves.
    let raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(() => {
        put(old.el, -old.dir * (w + GAP), ms);
        put(page, 0, ms);
      });
    });
    const done = () => {
      endSlide.current = null;
      window.clearTimeout(id);
      cancelAnimationFrame(raf);
      old.el.remove();
      settle(page);
      busy.current = false;
    };
    const id = window.setTimeout(done, ms + 60);
    endSlide.current = done;
  }, [pathname]);

  if (!phone) return null;
  const shown = [...new Set([held, next])].filter((p) => p !== null);
  return (
    <div className={s.stage} ref={stage} aria-hidden inert>
      {shown.map((p) => (
        <div
          key={p}
          className={s.pane}
          data-pane={p}
          ref={(el) => {
            if (el) panes.current.set(p, el);
            else panes.current.delete(p);
          }}
        >
          <Pane path={p} />
        </div>
      ))}
    </div>
  );
}
