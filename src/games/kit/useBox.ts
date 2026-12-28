"use client";

import { type RefObject, useLayoutEffect, useRef, useState } from "react";

/**
 * How big an element is right now, in px. For drawings that should fill their board on any screen: with
 * `viewBox={`0 0 ${w} ${h}`}` one unit is one pixel, so lines and dots keep their thickness and nothing is stretched.
 * 0 x 0 until it has been measured, which happens before the first paint.
 */
export function useBox<T extends Element>(): [RefObject<T | null>, { w: number; h: number }] {
  const ref = useRef<T | null>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      // clientWidth, not getBoundingClientRect: an element that springs in is measured at its real size.
      const [w, h] = [el.clientWidth, el.clientHeight];
      setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [ref, box];
}
