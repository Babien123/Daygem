"use client";

import { Spark } from "@/games/kit/Juice";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { sumPoints } from "@/games/kit/scoring";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { createLevels, drop, FIELD, type Placed, REGROW, scorePlace, slidePos, START_W } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Stack.module.css";

const H = 8; // block height in field units
const VIEW_H = 130;
const BASE_Y = VIEW_H - 16; // y of the base block's top

interface Block {
  x: number;
  w: number;
}
interface Falling extends Block {
  id: number;
  level: number;
  side: "l" | "r";
}

const color = (i: number) => `oklch(${72 - (i % 24) * 0.4}% 0.14 ${(285 + i * 7) % 360})`;

export function StackGame({ seed, onFinish }: GameViewProps) {
  const levels = useMemo(() => createLevels(seed), [seed]);
  const [tower, setTower] = useState<Block[]>([{ x: (FIELD - START_W) / 2, w: START_W }]);
  const [moving, setMoving] = useState<number>(0);
  const [falling, setFalling] = useState<Falling[]>([]);
  const [placed, setPlaced] = useState<Placed[]>([]);
  const [perfectRun, setPerfectRun] = useState(0);
  const [flash, setFlash] = useState<{ n: number; run: number } | null>(null);
  const [over, setOver] = useState(false);
  const placedRef = useRef<Placed[]>([]);
  const towerRef = useRef(tower);
  const levelStart = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const fallId = useRef(0);
  const height = tower.length - 1; // blocks placed on the base
  const lv = levels[Math.min(height, levels.length - 1)]!;
  const top = tower[tower.length - 1]!;

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  // Slide the current block.
  useEffect(() => {
    if (over) return;
    levelStart.current = performance.now();
    let raf = 0;
    const tick = () => {
      setMoving(slidePos(lv, top.w, performance.now() - levelStart.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [lv, top.w, over, height]);

  useEffect(() => {
    if (!over) return;
    const id = window.setTimeout(() => {
      if (finished.current) return;
      finished.current = true;
      const all = placedRef.current;
      onFinish({
        score: sumPoints(all),
        rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
        durationMs: Math.round(performance.now() - gameStart.current),
      });
    }, 2000);
    return () => window.clearTimeout(id);
  }, [over, onFinish]);

  const place = useCallback(() => {
    if (over) return;
    const t = towerRef.current;
    const topB = t[t.length - 1]!;
    const x = slidePos(lv, topB.w, performance.now() - levelStart.current);
    const d = drop(topB, x, topB.w);
    const level = t.length;
    if (d.cut) {
      const side: "l" | "r" = d.cut.x < topB.x ? "l" : "r";
      const id = ++fallId.current;
      setFalling((f) => [...f.slice(-6), { ...d.cut!, id, level, side }]);
    }
    if (!d.kept) {
      sfx.thud();
      setOver(true);
      return;
    }
    const run = d.perfect ? perfectRun + 1 : 0;
    let kept = d.kept;
    // Three perfects in a row and the block grows back a little.
    if (d.perfect && run >= 3) {
      const w = Math.min(START_W, kept.w + REGROW);
      kept = { x: Math.max(0, Math.min(FIELD - w, kept.x - (w - kept.w) / 2)), w };
    }
    const p = scorePlace(d.perfect, run);
    placedRef.current = [...placedRef.current, p];
    setPlaced(placedRef.current);
    setPerfectRun(run);
    if (d.perfect) setFlash({ n: placedRef.current.length, run });
    if (d.perfect) sfx.correct(Math.min(5, run));
    else sfx.place();
    towerRef.current = [...t, kept];
    setTower(towerRef.current);
  }, [over, lv, perfectRun]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== "Enter") return;
      e.preventDefault();
      place();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [place]);

  const yOf = (level: number) => BASE_Y - level * H;
  // Camera: keep the moving block around 35% from the top.
  const shift = Math.max(0, (tower.length + 1) * H - (BASE_Y - VIEW_H * 0.35));
  const perfects = placed.filter((p) => p.perfect).length;

  return (
    <div className={s.game}>
      <GameHud round={height} label="Height" prompt={over ? "Missed!" : perfectRun >= 2 ? `Perfect ×${perfectRun}` : "Tap to drop the block"} score={sumPoints(placed)} timer={null} />
      <div
        className={s.board}
        data-over={over || undefined}
        onPointerDown={(e) => {
          e.preventDefault();
          place();
        }}
        data-testid="stack-board"
        role="button"
        aria-label="Drop the block"
        tabIndex={0}
      >
        <svg viewBox={`0 0 ${FIELD} ${VIEW_H}`} className={s.svg} preserveAspectRatio="xMidYMax meet" aria-hidden>
          <defs>
            <linearGradient id="stack-shine" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.28" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g className={s.world} style={{ transform: `translateY(${shift}px)` }}>
            <rect x="-50" y={BASE_Y + H} width={FIELD + 100} height="200" className={s.ground} />
            {tower.map((b, i) => (
              <g key={i} className={i === tower.length - 1 && i > 0 ? s.landed : undefined}>
                <rect x={b.x} y={yOf(i)} width={b.w} height={H} fill={color(i)} rx="0.6" />
                <rect x={b.x} y={yOf(i)} width={b.w} height={H} fill="url(#stack-shine)" rx="0.6" />
              </g>
            ))}
            {!over && (
              <g>
                <rect x={moving} y={yOf(tower.length)} width={top.w} height={H} fill={color(tower.length)} rx="0.6" />
                <rect x={moving} y={yOf(tower.length)} width={top.w} height={H} fill="url(#stack-shine)" rx="0.6" />
              </g>
            )}
            {falling.map((f) => (
              <rect key={f.id} x={f.x} y={yOf(f.level)} width={f.w} height={H} fill={color(f.level)} rx="0.6" className={s.fall} data-side={f.side} />
            ))}
            {flash && (
              <rect key={flash.n} x={top.x - 1.5} y={yOf(tower.length - 1) - 1.5} width={top.w + 3} height={H + 3} rx="1.5" className={s.ring} />
            )}
          </g>
        </svg>
        <div className={s.height}>
          <span className="num">{height}</span>
        </div>
        {flash && (
          <span key={`p${flash.n}`} className={s.perfect}>
            Perfect{flash.run > 1 ? ` ×${flash.run}` : ""}
            <Spark tone={flash.run > 1 ? "great" : "good"} sparks={12} spread={80} />
          </span>
        )}
      </div>
      <p className={s.hint}>{over ? `${height} blocks · ${perfects} perfect` : "Overhang gets cut off. Land it exactly for a perfect; three in a row grows the block back."}</p>
    </div>
  );
}
