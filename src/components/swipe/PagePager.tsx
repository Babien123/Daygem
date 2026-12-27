"use client";

import { usePathname, useRouter } from "next/navigation";
import { lazy, memo, startTransition, Suspense, useEffect, useLayoutEffect, useRef, useState, type ComponentType } from "react";
import { flushSync } from "react-dom";
import { setLitPane } from "@/components/console/ambient";
import { usePhone } from "@/components/mobile/usePhone";
import { PaneContext, plainPages, setArriving, setShownPage, type Spot, tellPageDrag, TOP } from "./pager-store";
import { type Dir, direction, intent, isSwipePage, neighbour, nextToDraw, PAGE_ORDER, rubber, settleMs, type SwipePage, tabOf, turns } from "./swipe";
import s from "./PagePager.module.css";

const LOAD: Record<SwipePage, () => Promise<{ default: ComponentType }>> = {
  "/": () => import("@/components/console/ConsoleHome").then((m) => ({ default: () => <m.ConsoleHome /> })),
  "/explore": () => import("@/views/ExplorePageView").then((m) => ({ default: m.ExplorePageView })),
  "/profile": () => import("@/views/ProfilePageView").then((m) => ({ default: m.ProfilePageView })),
  "/leagues": () => import("@/views/LeaguesPageView").then((m) => ({ default: m.LeaguesPageView })),
  "/leaderboards": () => import("@/views/LeaderboardsPageView").then((m) => ({ default: m.LeaderboardsPageView })),
};
const VIEW = Object.fromEntries(Object.entries(LOAD).map(([path, load]) => [path, lazy(load)])) as unknown as Record<SwipePage, ComponentType>;

const HINT_KEY = "daygem:swiped";
const recall = (key: string) => {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return "1";
  }
};
const knowsSwipe = () => {
  try {
    window.localStorage.setItem(HINT_KEY, "1");
  } catch {
    /* private mode: they may see the hint again */
  }
};

const EASE = "cubic-bezier(0.22, 0.9, 0.28, 1)";
/** The dark gap between two pages while they move. */
const GAP = 20;
/** The pages lie a little further back while they move, like cards being pushed along. */
const BACK = 0.07;

/** One of the pages lying ready, scrolled to where you left it. */
const Pane = memo(function Pane({ path, spot }: { path: SwipePage; spot: Spot }) {
  const View = VIEW[path];
  return (
    <PaneContext value={{ path, spot }}>
      <Suspense
        fallback={
          <div className={s.ghost}>
            <i />
            <i />
            <i />
          </div>
        }
      >
        <div style={spot.y ? { transform: `translateY(${-spot.y}px)` } : undefined}>
          <View />
          <Pictures />
        </div>
      </Suspense>
    </PaneContext>
  );
});

/** Browsers don't fetch lazy pictures that are out of sight, but these should be there when the page comes in. */
function Pictures() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    for (const img of ref.current?.closest("[data-pane]")?.querySelectorAll<HTMLImageElement>('img[loading="lazy"]') ?? []) img.loading = "eager";
  });
  return <i ref={ref} hidden />;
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
}
function settle(el: HTMLElement | null) {
  if (!el) return;
  for (const p of ["transition", "transform", "transform-origin"]) el.style.removeProperty(p);
}

/**
 * Phones: the main pages lie side by side, and a sideways swipe turns to the next. The other pages are
 * drawn in advance, one at a time while the phone is idle, so a swipe only has to move them. The one that
 * has landed stays on top ("held") while the router puts the same page underneath, and then steps aside
 * without a flicker. So a turn never waits for the network, and quick swipes can follow on each other.
 * Each page comes back where you left it. A tapped tab slides the same way, with a still picture of the
 * old page going out, and opens its page from the top.
 *
 * Everything that happens during a swipe is done straight on the elements: no React work while a finger moves.
 */
export function PagePager() {
  const pathname = usePathname();
  const router = useRouter();
  const phone = usePhone();
  const on = phone && isSwipePage(pathname);
  const [drawn, setDrawn] = useState<readonly SwipePage[]>([]);
  const [spots, setSpots] = useState<Partial<Record<SwipePage, Spot>>>({});
  const panes = useRef(new Map<string, HTMLDivElement>());
  const stage = useRef<HTMLDivElement>(null);
  const block = useRef<HTMLDivElement>(null);

  // The gesture's handlers live as long as the page; they read the latest values here.
  const now = useRef({ pathname, router, spots, drawn });
  useLayoutEffect(() => {
    now.current = { pathname, router, spots, drawn };
  });
  /** The page that has been swiped to and covers the real one until that has caught up. */
  const held = useRef<SwipePage | null>(null);
  /** True while a finger drags or a page is still moving. */
  const busy = useRef(false);
  /** The old page's picture, taken when a tab is tapped. */
  const still = useRef<{ el: HTMLElement; to: string; dir: Dir } | null>(null);
  const endSlide = useRef<(() => void) | null>(null);
  /** Stops the nudge that shows a new player the page can be swiped. */
  const endHint = useRef<(() => void) | null>(null);
  const waiting = useRef<{ raf: number; timer: number }>({ raf: 0, timer: 0 });

  const paneOf = (path: SwipePage | null) => (path ? panes.current.get(path) : undefined);
  /** Shows a page that lies ready, drawing it now if it isn't yet. */
  const show = (path: SwipePage) => {
    if (!now.current.drawn.includes(path)) flushSync(() => setDrawn((d) => (d.includes(path) ? d : [...d, path])));
    const el = paneOf(path);
    if (el) el.dataset.live = "";
    return el;
  };
  const hide = (path: SwipePage | null) => {
    const el = paneOf(path);
    if (!el) return;
    delete el.dataset.live;
    settle(el);
  };
  /** The real page under a held one: there to be tapped, not seen twice; or not to be touched yet. */
  const cover = (how: "wait" | "ready" | null) => {
    // Set on these two elements and nowhere above them: a mark on <html> makes the phone go through every
    // element of the page again, in the middle of a swipe.
    main()?.style.setProperty("opacity", how ? "0" : "");
    if (block.current) block.current.style.display = how === "wait" ? "block" : "";
  };
  /** Remembers what the page we are leaving shows, and how far down it is. */
  const remember = (y: number) => {
    const { pathname: path } = now.current;
    if (!isSwipePage(path) || held.current) return;
    const spot = { search: window.location.search.slice(1), y: Math.round(y) };
    const old = now.current.spots[path] ?? TOP;
    if (old.search !== spot.search || old.y !== spot.y) startTransition(() => setSpots((all) => ({ ...all, [path]: spot })));
  };
  const release = () => {
    window.clearTimeout(waiting.current.timer);
    cancelAnimationFrame(waiting.current.raf);
    const path = held.current;
    held.current = null;
    setArriving(null);
    cover(null);
    hide(path);
    setLitPane(null);
    setShownPage(null);
  };
  /** The router has put the held page underneath: step aside once that has its content (or is scrolled). */
  const arrive = () => {
    const path = held.current;
    if (!path || now.current.pathname !== path) return;
    window.clearTimeout(waiting.current.timer);
    cancelAnimationFrame(waiting.current.raf);
    cover("ready");
    const { y } = now.current.spots[path] ?? TOP;
    const t0 = performance.now();
    window.scrollTo(0, y);
    let at = window.scrollY;
    // Something still loading on both is no reason to wait.
    const loading = (el: Element | null | undefined) => !!el?.querySelector(".skeleton, [aria-busy=true]");
    const look = () => {
      const touched = Math.abs(window.scrollY - at) > 2;
      if (!touched && Math.abs(at - y) > 2) {
        // The page was still too short to go that far down.
        window.scrollTo(0, y);
        at = window.scrollY;
      }
      const more = !touched && performance.now() - t0 < 1500 && ((loading(main()) && !loading(paneOf(path))) || Math.abs(at - y) > 2);
      if (!busy.current && !more) return release();
      waiting.current.raf = requestAnimationFrame(look);
    };
    waiting.current.raf = requestAnimationFrame(look);
  };

  useEffect(() => {
    if (!phone) return;
    let start: { x: number; y: number; target: Element | null } | null = null;
    let drag: { dir: Dir; from: string; to: SwipePage | null; x0: number; dx: number; cur: HTMLElement | null } | null = null;
    let trail: { x: number; t: number }[] = [];
    let landing: (() => void) | null = null;
    let timer = 0;

    const begin = (dir: Dir, x: number) => {
      landing?.();
      endSlide.current?.();
      // The real page is in place under the held one: use that.
      if (held.current && held.current === now.current.pathname) release();
      const from = held.current ?? now.current.pathname;
      const to = neighbour(from, dir);
      busy.current = true;
      const cur = paneOf(held.current) ?? main();
      if (cur === main()) lift(cur);
      if (to) {
        show(to);
        setLitPane(to);
      }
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
        put(paneOf(drag.to), drag.dx + drag.dir * (w + GAP));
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
      if (to) put(paneOf(to), turn ? 0 : dir * (w + GAP), ms);
      // The bar's light goes the rest of the way by itself.
      if (turn) setShownPage(to);
      else setLitPane(held.current);
      tellPageDrag(null);
      landing = () => {
        landing = null;
        window.clearTimeout(timer);
        busy.current = false;
        settle(main());
        if (!turn) {
          hide(to);
          return;
        }
        const old = held.current;
        remember(window.scrollY);
        held.current = to;
        hide(old);
        put(paneOf(to), 0);
        cover("wait");
        knowsSwipe();
        const spot = now.current.spots[to] ?? TOP;
        setArriving({ path: to, spot });
        // The router never gets there (no network at all?): show the page we really are on.
        window.clearTimeout(waiting.current.timer);
        waiting.current.timer = window.setTimeout(() => !busy.current && release(), 8000);
        now.current.router.push(spot.search ? `${to}?${spot.search}` : to, { scroll: false });
        // Swiped back before the router had even left: already there.
        arrive();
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
      endHint.current?.();
      const t = e.touches[0];
      if (e.touches.length !== 1 || !t) {
        start = null;
        return end(true);
      }
      // The outermost edges belong to the phone's own back gesture.
      if (t.clientX < 18 || t.clientX > window.innerWidth - 18) return;
      if (!isSwipePage(held.current ?? now.current.pathname)) return;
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
        const ours = what === "turn" && !ownsSwipe(start.target, dir);
        start = null;
        if (!ours) return;
        // (Not cancelable while the page still glides from a scroll; sideways it stands still either way.)
        if (e.cancelable) e.preventDefault();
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
      if (held.current) release();
      endHint.current?.();
      remember(window.scrollY);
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
      if (held.current) release();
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
      settle(main());
      release();
    };
  }, [phone]);

  useLayoutEffect(() => {
    if (!on) return;
    document.documentElement.dataset.swipe = "";
    return () => void delete document.documentElement.dataset.swipe;
  }, [on]);

  // The other pages, drawn one at a time while nothing else is going on: the ones beside this first.
  useEffect(() => {
    if (!on || plainPages()) return;
    const path = nextToDraw(pathname, drawn);
    if (!path) return;
    let idle = 0;
    const draw = () => {
      if (busy.current) return void (id = window.setTimeout(draw, 300));
      startTransition(() => setDrawn((d) => (d.includes(path) ? d : [...d, path])));
    };
    const whenIdle = () => {
      if (typeof window.requestIdleCallback === "function") idle = window.requestIdleCallback(draw, { timeout: 1500 });
      else draw();
    };
    let id = window.setTimeout(whenIdle, drawn.length ? 120 : 350);
    return () => {
      window.clearTimeout(id);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [on, pathname, drawn]);

  // The router's own copy of each main page, so that landing on it needs no network either.
  useEffect(() => {
    if (!on) return;
    const id = window.setTimeout(() => {
      for (const p of PAGE_ORDER) router.prefetch(p);
    }, 500);
    return () => window.clearTimeout(id);
  }, [on, router]);

  // The first time on Home the page gives a little nudge to the side: there is more over there.
  const hintReady = on && pathname === "/" && drawn.includes("/explore");
  useEffect(() => {
    if (!hintReady || recall(HINT_KEY) || plainPages() || calm()) return;
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    const stop = () => {
      endHint.current = null;
      timers.forEach((t) => window.clearTimeout(t));
    };
    at(1600, () => {
      if (busy.current || held.current || still.current || window.scrollY > 40 || document.querySelector("[role=dialog]")) return;
      const page = main();
      const beside = show("/explore");
      const w = window.innerWidth;
      const go = (x: number, ms: number) => {
        put(page, -x, ms);
        put(beside, w + GAP - x, ms);
      };
      lift(page);
      go(0, 0);
      knowsSwipe();
      at(40, () => go(84, 460));
      at(560, () => go(0, 380));
      at(960, () => go(34, 260));
      at(1240, () => go(0, 320));
      const done = () => {
        stop();
        settle(page);
        hide("/explore");
      };
      at(1600, done);
      endHint.current = done;
    });
    return () => (endHint.current ? endHint.current() : stop());
    // `show` and the others only touch refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintReady]);

  // The router has changed page.
  useLayoutEffect(() => {
    if (held.current === pathname) arrive();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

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
  return (
    <>
    <div className={s.block} ref={block} aria-hidden />
    <div className={s.stage} ref={stage} aria-hidden inert>
      {drawn.map((p) => (
        <div
          key={p}
          className={s.pane}
          data-pane={p}
          ref={(el) => {
            if (el) panes.current.set(p, el);
            else panes.current.delete(p);
          }}
        >
          <Pane path={p} spot={spots[p] ?? TOP} />
        </div>
      ))}
    </div>
    </>
  );
}
