"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import beside from "@/games/headcount/beside.module.css";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { Miss, PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { BigTitle } from "@/games/pairs/toys";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { floorOf, furnitureOf, OBJECT_LABEL, ObjectArt, ObjectIcon } from "./Art";
import { CLEAN_BONUS, createHouses, type Door, H, type House, type ObjectId, type Pick, type Room, scorePick, W, walkMs } from "./logic";
import s from "./Floorplan.module.css";

type Phase = "intro" | "walk" | "ask" | "feedback" | "done";
/** 0: heading for the door, 1: heading for the middle of the room, 2: standing there while something happens. */
type Leg = 0 | 1 | 2;

/** Outer wall, and half of a wall between two rooms, in plan units. */
const PAD = 4;
const HALF = 3;
/** How much of a wall's front you see: the plan is looked at a little from below. */
const FACE = 8;
const pct = (v: number, of: number) => `${((v + PAD) / of) * 100}%`;

/** On an upright screen the house is turned on its side, so that it fills the phone. */
const UPRIGHT = "(max-aspect-ratio: 1/1)";
function useUpright() {
  return useSyncExternalStore(
    (onChange) => {
      const mq = window.matchMedia(UPRIGHT);
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () => window.matchMedia(UPRIGHT).matches,
    () => false,
  );
}
const turnRoom = (r: Room): Room => ({ ...r, x: r.y, y: r.x, w: r.h, h: r.w, cx: r.cy, cy: r.cx });
const turnDoor = (d: Door): Door => ({ ...d, x: d.y, y: d.x, dir: d.dir === "v" ? "h" : "v" });

/** Where the walk is: who is being carried, and what is happening right now. */
function walkState(house: House, si: number, leg: Leg) {
  let carrying: ObjectId | null = null;
  for (let i = 0; i <= si && i < house.stops.length; i++) {
    const ev = house.stops[i]!.event;
    if (!ev) continue;
    const done = i < si || leg === 2;
    if (!done) continue;
    if (ev.kind === "pick") carrying = ev.obj;
    if (ev.kind === "put") carrying = null;
  }
  const stop = house.stops[si]!;
  const now = leg === 2 ? stop.event : null;
  // While picking up, the object is shown in the room, not yet on the walker.
  if (now?.kind === "pick") carrying = null;
  return { carrying, now };
}

export function FloorplanGame({ seed, onFinish }: GameViewProps) {
  const houses = useMemo(() => createHouses(seed), [seed]);
  const [hi, setHi] = useState(0);
  const [phase, setPhase] = useState<Phase>("intro");
  const [si, setSi] = useState(0);
  const [leg, setLeg] = useState<Leg>(1);
  const [ai, setAi] = useState(0);
  const [picks, setPicks] = useState<Pick[]>([]);
  const [bonus, setBonus] = useState(0);
  const picksRef = useRef<Pick[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts(6);
  const house = houses[hi]!;
  const upright = useUpright();
  const rooms = useMemo(() => (upright ? house.rooms.map(turnRoom) : house.rooms), [house, upright]);
  const doors = useMemo(() => (upright ? house.doors.map(turnDoor) : house.doors), [house, upright]);
  const [VW, VH] = upright ? [H + PAD * 2, W + PAD * 2] : [W + PAD * 2, H + PAD * 2];
  const housePicks = useMemo(() => {
    const before = houses.slice(0, hi).reduce((t, h) => t + h.asks.length, 0);
    return picks.slice(before, before + house.asks.length);
  }, [picks, houses, hi, house.asks.length]);
  const last = picks[picks.length - 1];

  useEffect(() => {
    gameStart.current = performance.now();
  }, []);

  // The walk and the pauses, one timer at a time.
  useEffect(() => {
    let ms = 0;
    let go = () => {};
    if (phase === "intro") {
      ms = 1300;
      go = () => {
        setSi(0);
        setLeg(1);
        setPhase("walk");
      };
    } else if (phase === "walk") {
      const stop = house.stops[si]!;
      const advance = () => {
        if (si + 1 < house.stops.length) {
          setSi(si + 1);
          setLeg(0);
        } else {
          setAi(0);
          setPhase("ask");
        }
      };
      if (si === 0) {
        ms = 600;
        go = advance;
      } else if (leg === 0) {
        ms = house.moveMs;
        go = () => setLeg(1);
      } else if (leg === 1) {
        ms = house.moveMs;
        go = () => {
          if (stop.event) {
            if (stop.event.kind === "pick") sfx.pop();
            else sfx.place();
            setLeg(2);
          } else advance();
        };
      } else {
        ms = house.dwellMs;
        go = advance;
      }
    } else if (phase === "feedback") {
      ms = last?.right ? 700 : 1500;
      go = () => {
        if (ai + 1 < house.asks.length) {
          setAi(ai + 1);
          setPhase("ask");
          return;
        }
        if (housePicks.every((p) => p.right)) {
          setBonus((b) => b + CLEAN_BONUS);
          sfx.solved();
          burst({ x: 50, y: 45, tone: "great", sparks: 26, spread: 190 });
        }
        setPhase("done");
      };
    } else return;
    const id = window.setTimeout(go, ms);
    return () => window.clearTimeout(id);
  }, [phase, si, leg, ai, house, last, housePicks, burst]);

  const tap = useCallback(
    (room: number) => {
      if (phase !== "ask") return;
      const obj = house.asks[ai]!;
      const p = scorePick(house, obj, room, streakOf(picksRef.current, (x) => x.right));
      picksRef.current = [...picksRef.current, p];
      setPicks(picksRef.current);
      if (p.right) {
        const r = rooms[room]!;
        burst({ x: ((r.cx + PAD) / VW) * 100, y: ((r.cy + PAD) / VH) * 100, tone: p.multiplier >= 1.3 ? "great" : "good", sparks: 10, spread: 50 });
      }
      setPhase("feedback");
    },
    [phase, house, rooms, VW, VH, ai, burst],
  );

  const next = useCallback(() => {
    if (hi + 1 < houses.length) {
      setHi(hi + 1);
      setAi(0);
      setSi(0);
      setLeg(1);
      setPhase("intro");
      scrollGameIntoView(rootRef.current);
      return;
    }
    if (finished.current) return;
    finished.current = true;
    const all = picksRef.current;
    onFinish({
      score: sumPoints(all) + bonus,
      rounds: all.map(({ quality, points }): RoundOutcome => ({ quality, points })),
      durationMs: Math.round(performance.now() - gameStart.current),
      perfect: all.every((p) => p.right),
    });
  }, [hi, houses.length, bonus, onFinish]);

  const score = sumPoints(picks) + bonus;
  const streak = streakOf(picks, (x) => x.right);
  const obj = house.asks[ai]!;
  const moves = house.stops.filter((x) => x.event?.kind === "pick").length;

  // The walker: in the room of the current stop once past the door.
  const walking = phase === "walk";
  const stop = house.stops[si]!;
  const door = walking && leg === 0 && stop.door >= 0 ? doors[stop.door]! : null;
  const here = rooms[stop.room]!;
  // The light stands above the middle so whatever it leaves is not under it.
  const pos = door ? { x: door.x, y: door.y } : { x: here.cx, y: here.cy - Math.min(30, here.h * 0.27) };
  const litRoom = walking ? (door ? house.stops[si - 1]!.room : stop.room) : -1;
  const { carrying, now } = walking ? walkState(house, si, leg) : { carrying: null, now: null };

  // Objects drawn in rooms: what is happening right now during the walk; answers afterwards.
  const shown: { obj: ObjectId; room: number; tone?: string; label?: string }[] = [];
  if (now) shown.push({ obj: now.obj, room: now.room, label: now.kind === "pick" ? "picked up" : now.kind === "put" ? "moved here" : OBJECT_LABEL[now.obj] });
  if (phase === "ask" || phase === "feedback") {
    housePicks.forEach((p, i) => {
      const o = house.asks[i]!;
      shown.push({ obj: o, room: house.final[o]!, tone: i === housePicks.length - 1 && phase === "feedback" ? (p.right ? "right" : "answer") : "faded" });
    });
  }
  if (phase === "done") house.asks.forEach((o, i) => shown.push({ obj: o, room: house.final[o]!, tone: housePicks[i]?.right ? "right" : "answer" }));

  const roomState = (r: number) => {
    if (phase === "feedback" && last) {
      if (r === house.final[obj]) return last.right ? "right" : "answer";
      if (r === last.tapped) return "wrong";
    }
    if (r === litRoom) return "lit";
    return undefined;
  };

  /** The colour a room takes while an answer is shown, under the things in it. */
  const mark = (r: number) => {
    if (phase !== "done") return roomState(r);
    const i = house.asks.findIndex((o) => house.final[o] === r);
    return i < 0 ? undefined : housePicks[i]?.right ? "right" : "answer";
  };

  let prompt: ReactNode = "Follow the light";
  if (phase === "intro") prompt = `House ${hi + 1}`;
  else if (phase === "ask") prompt = `Object ${ai + 1} of ${house.asks.length}`;
  else if (phase === "feedback" && last)
    prompt = last.right ? (
      <PointsLine points={last.points} parts={["100 found"]} multiplier={last.multiplier} />
    ) : (
      <Miss>{last.stale ? "That's where it was first" : "It was here"}</Miss>
    );
  else if (phase === "done") prompt = housePicks.every((p) => p.right) ? `Tidy house +${CLEAN_BONUS}` : "Here is where everything ended up";

  return (
    <div className={s.game} ref={rootRef} data-testid="floorplan" data-phase={phase} data-house={hi} data-answer={phase === "ask" ? house.final[obj] : undefined}>
      <GameHud round={hi + 1} rounds={houses.length} label="House" prompt={prompt} score={score} timer={walking ? { key: `w${hi}`, ms: walkMs(house), tone: "accent" } : null} />
      <div className={k.duo}>
        <div className={k.fit} style={{ "--ratio": VW / VH } as CSSProperties}>
          <div className={s.plan} key={`p${hi}`} data-phase={phase}>
            <svg className={s.svg} viewBox={`${-PAD} ${-PAD} ${VW} ${VH}`} aria-hidden>
              <defs>
                {/* Shade over a flat white wall: phones that force dark pages turn the light end of a gradient black. */}
                <linearGradient id="fp-wall" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#a988f2" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#a988f2" stopOpacity="0.45" />
                  <stop offset="1" stopColor="#a988f2" />
                </linearGradient>
                <linearGradient id="fp-floor" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#6a40e2" />
                  <stop offset="1" stopColor="#5630c4" />
                </linearGradient>
                <radialGradient id="fp-lit" cx="50%" cy="45%" r="75%">
                  <stop offset="0" stopColor="#ffc93e" />
                  <stop offset="0.45" stopColor="#ffb52a" />
                  <stop offset="1" stopColor="#ee7f10" />
                </radialGradient>
                <radialGradient id="fp-orb" cx="38%" cy="32%" r="75%">
                  <stop offset="0" stopColor="#ffb21c" stopOpacity="0" />
                  <stop offset="0.5" stopColor="#ffb21c" stopOpacity="0.28" />
                  <stop offset="1" stopColor="#ffb21c" />
                </radialGradient>
                <radialGradient id="fp-halo">
                  <stop offset="0" stopColor="#ffc95a" stopOpacity="0.95" />
                  <stop offset="0.4" stopColor="#ffc53a" stopOpacity="0.55" />
                  <stop offset="1" stopColor="#ffbe2a" stopOpacity="0" />
                </radialGradient>
                <pattern id="fp-tiles" width="14" height="14" patternUnits="userSpaceOnUse">
                  <path d="M0 0 H14 V14" className={s.joint} />
                </pattern>
                <pattern id="fp-boards" width="44" height="16" patternUnits="userSpaceOnUse">
                  <path d="M0 0 H44 M0 8 H44 M12 0 V8 M34 8 V16" className={s.joint} />
                </pattern>
              </defs>
              {["#fff", "url(#fp-wall)"].map((paint) => <rect key={paint} x={-PAD} y={-PAD} width={VW} height={VH} rx="9" fill={paint} />)}
              {rooms.map((r, i) => {
                const [x, y, w, h] = [r.x + HALF, r.y + HALF, r.w - HALF * 2, r.h - HALF * 2];
                const kind = floorOf(r.name);
                const size = Math.min(34, w * 0.36, h * 0.36);
                return (
                  <g key={i}>
                    <rect x={x} y={y} width={w} height={h} rx="3" fill="url(#fp-floor)" />
                    <rect x={x} y={y} width={w} height={h} rx="3" className={s.dusk} data-on={i === litRoom || undefined} />
                    <rect x={x} y={y} width={w} height={h} rx="3" fill="url(#fp-lit)" className={s.lit} data-on={i === litRoom || undefined} />
                    {kind === "rug" ? (
                      <rect x={x + 7} y={y + FACE + 15} width={w - 14} height={h - FACE - 22} rx="7" className={s.rug} />
                    ) : (
                      <rect x={x} y={y} width={w} height={h} rx="3" fill={`url(#fp-${kind})`} />
                    )}
                    <path d={furnitureOf(r.name)} transform={`translate(${x + w - size - 5} ${y + h - size - 5}) scale(${size / 40})`} className={s.furniture} />
                    <rect x={x} y={y} width={w} height={h} rx="3" className={s.mark} data-state={mark(i)} />
                    {/* The front of the wall above, and the shadow it throws. */}
                    <rect x={x} y={y} width={w} height={FACE} rx="2" className={s.face} />
                    <rect x={x} y={y + FACE} width={w} height="4" className={s.shade} />
                  </g>
                );
              })}
              {doors.map((d, i) =>
                d.dir === "v" ? (
                  <rect key={i} className={s.door} x={d.x - HALF - 0.5} y={d.y - 11} width={HALF * 2 + 1} height="22" />
                ) : (
                  <rect key={i} className={s.door} x={d.x - 11} y={d.y - HALF - 0.5} width="22" height={HALF * 2 + FACE + 0.5} />
                ),
              )}
              {shown.map(({ obj: o, room, tone, label }) => {
                const r = rooms[room]!;
                const size = Math.min(46, r.w * 0.48, r.h * 0.48);
                const letters = Math.max(9.5, Math.min(13, r.h * 0.13));
                return (
                  <g key={`${o}-${room}-${tone ?? "now"}`} className={s.obj} data-tone={tone} style={{ "--ox": `${r.cx}px`, "--oy": `${r.cy + r.h * 0.07}px` } as CSSProperties}>
                    <g transform={`translate(${-size / 2} ${-size / 2}) scale(${size / 100})`}>
                      <ObjectArt id={o} />
                    </g>
                    {label && (
                      <text y={size / 2 + letters} textAnchor="middle" className={s.objLabel} fontSize={letters}>
                        {label}
                      </text>
                    )}
                  </g>
                );
              })}
              {walking && (
                <g className={s.walker} style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transitionDuration: `${si === 0 ? 0 : house.moveMs}ms` }}>
                  <circle r="34" fill="url(#fp-halo)" />
                  <g className={s.rays}>
                    {Array.from({ length: 8 }, (_, i) => (
                      <path key={i} d="M0 -12.5 V-17" transform={`rotate(${i * 45})`} />
                    ))}
                  </g>
                  <circle r="8.5" fill="url(#fp-orb)" />
                  <circle cx="-2.6" cy="-2.8" r="2.2" fill="#fff" />
                  {carrying && (
                    <g transform="translate(-15 -44) scale(0.3)">
                      <g className={s.carried}>
                        <ObjectArt id={carrying} />
                      </g>
                    </g>
                  )}
                </g>
              )}
            </svg>
            {rooms.map((r, i) => (
              <button
                key={i}
                type="button"
                className={s.room}
                style={{ left: pct(r.x + HALF, VW), top: pct(r.y + HALF, VH), width: `${((r.w - HALF * 2) / VW) * 100}%`, height: `${((r.h - HALF * 2) / VH) * 100}%` }}
                data-state={roomState(i)}
                data-testid="floorplan-room"
                data-room={i}
                disabled={phase !== "ask"}
                onClick={() => tap(i)}
                aria-label={r.name}
              >
                <span className={s.name}>{r.name}</span>
              </button>
            ))}
            {phase === "intro" && (
              <BigTitle ms={1300} sub={moves === 0 ? "Watch where each one is left" : moves === 1 ? "Then one of them gets moved" : `Then ${moves} of them get moved`}>
                {house.asks.length} things
              </BigTitle>
            )}
            <Bursts bursts={bursts} />
          </div>
        </div>

        <div className={`${s.side} ${beside.large}`}>
          {phase === "ask" || phase === "feedback" ? (
            <div className={s.find} key={`f${hi}-${ai}`}>
              <ObjectIcon id={obj} className={s.findIcon} />
              <span className={s.findText}>
                Where {obj === "glasses" ? "are" : "is"} the <b>{OBJECT_LABEL[obj]}</b>
                {moves > 0 ? " now" : ""}?
              </span>
              <span className={s.pips} aria-hidden>
                {house.asks.map((_, i) => (
                  <i key={i} data-state={i < housePicks.length ? (housePicks[i]!.right ? "right" : "wrong") : i === ai ? "now" : undefined} />
                ))}
              </span>
            </div>
          ) : phase === "done" ? (
            <>
              <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
              <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="floorplan-next">
                {hi + 1 < houses.length ? "Next house" : "See results"} →
              </button>
            </>
          ) : (
            <p className={`${k.hint} ${beside.hint}`}>{moves > 0 ? "Watch closely: some things get picked up again and moved." : "Remember which room each thing is left in."}</p>
          )}
        </div>
      </div>
    </div>
  );
}
