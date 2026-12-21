"use client";

import { type RefObject, useRef } from "react";

/**
 * Tap-or-drag input for grid puzzles (Campsite, Lamplight). A tap calls `onTap(cell)`.
 * A drag "paints": the first cell decides the mode (an empty start paints marks on empty cells,
 * a marked start wipes marks), and `onPaint(cells, mode)` gets each new batch of cells.
 * Cells are elements with `data-cell="<index>"` inside the board.
 */
export function useGridPaint({
  boardRef,
  enabled,
  stateOf,
  onTap,
  onPaint,
}: {
  boardRef: RefObject<HTMLElement | null>;
  enabled: boolean;
  /** "empty" | "mark" | "other" for a cell; "other" cells (pieces, walls) are never painted. */
  stateOf: (cell: number) => "empty" | "mark" | "other";
  onTap: (cell: number) => void;
  onPaint: (cells: number[], mode: "mark" | "wipe") => void;
}) {
  const drag = useRef<{ start: number; moved: boolean; mode: "mark" | "wipe" | null; last: number } | null>(null);

  const cellAt = (e: React.PointerEvent) => {
    // Hit-test the real cell under the pointer (pointer capture retargets events to the board).
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-cell]");
    if (hit && boardRef.current?.contains(hit)) return Number(hit.dataset.cell);
    return null;
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (!enabled || e.button > 0) return;
    const cell = cellAt(e);
    if (cell === null) return;
    e.preventDefault();
    boardRef.current?.setPointerCapture?.(e.pointerId);
    const st = stateOf(cell);
    drag.current = { start: cell, moved: false, mode: st === "empty" ? "mark" : st === "mark" ? "wipe" : null, last: cell };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !enabled) return;
    const cell = cellAt(e);
    if (cell === null || cell === d.last) return;
    d.last = cell;
    const first = !d.moved;
    d.moved = true;
    if (!d.mode) return;
    const want = d.mode === "mark" ? "empty" : "mark";
    const batch = [...(first ? [d.start] : []), cell].filter((c) => stateOf(c) === want);
    if (batch.length) onPaint(batch, d.mode);
  };
  const onPointerUp = () => {
    const d = drag.current;
    drag.current = null;
    if (!d || !enabled || d.moved) return;
    onTap(d.start);
  };
  const onPointerCancel = () => {
    drag.current = null;
  };
  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel };
}
