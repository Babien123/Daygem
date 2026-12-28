"use client";

import { useEffect, useLayoutEffect, useState } from "react";

const useLayout = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** The size of an element on screen, 0 x 0 until it has been measured. */
export function useSize(): [(el: Element | null) => void, { w: number; h: number }] {
  const [el, setEl] = useState<Element | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayout(() => {
    if (!el) return;
    const read = () => setSize((s) => (s.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [el]);
  return [setEl, size];
}
