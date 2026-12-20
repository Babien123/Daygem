"use client";

import { type CSSProperties, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud, scrollGameIntoView } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { MissSound, PointsLine } from "@/games/kit/PointsLine";
import k from "@/games/kit/Stage.module.css";
import { comboMultiplier, streakOf, sumPoints } from "@/games/kit/scoring";
import { sfx } from "@/platform/sfx";
import type { GameViewProps, RoundOutcome } from "@/platform/types";
import { OBJECT_LABEL, ObjectArt, ObjectIcon } from "./Art";
import { CLEAN_BONUS, createHouses, H, type House, type ObjectId, type Pick, scorePick, W, walkMs } from "./logic";
import s from "./Floorplan.module.css";

type Phase = "intro" | "walk" | "ask" | "feedback" | "done";
/** 0: heading for the door, 1: heading for the middle of the room, 2: standing there while something happens. */
type Leg = 0 | 1 | 2;

const PAD = 4;
const VW = W + PAD * 2;
const VH = H + PAD * 2;
const pct = (v: number, of: number) => `${((v + PAD) / of) * 100}%`;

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
          burst({ x: 50, y: 45, tone: "great", label: `Tidy house +${CLEAN_BONUS}`, sparks: 16, spread: 90 });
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
        const r = house.rooms[room]!;
        burst({ x: ((r.cx + PAD) / VW) * 100, y: ((r.cy + PAD) / VH) * 100, tone: p.multiplier >= 1.3 ? "great" : "good", sparks: 10, spread: 50 });
      }
      setPhase("feedback");
    },
    [phase, house, ai, burst],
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
  const drops = house.asks.length;

  // The walker: in the room of the current stop once past the door.
  const walking = phase === "walk";
  const stop = house.stops[si]!;
  const door = walking && leg === 0 && stop.door >= 0 ? house.doors[stop.door]! : null;
  const here = house.rooms[stop.room]!;
  // The light stands a little above the middle so whatever it leaves is not under it.
  const pos = door ? { x: door.x, y: door.y } : { x: here.cx, y: here.cy - 16 };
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

  let prompt: ReactNode = "Follow the light";
  if (phase === "intro") prompt = `House ${hi + 1}`;
  else if (phase === "ask") prompt = `Object ${ai + 1} of ${house.asks.length}`;
  else if (phase === "feedback" && last)
    prompt = last.right ? (
      <PointsLine points={last.points} parts={["100 found"]} multiplier={last.multiplier} />
    ) : (
      <span className={s.bad}>
        <MissSound />
        {last.stale ? "That's where it was first" : "It was here"}
      </span>
    );
  else if (phase === "done") prompt = housePicks.every((p) => p.right) ? <span className={s.good}>Tidy house +{CLEAN_BONUS}</span> : "Here is where everything ended up";

  return (
    <div className={s.game} ref={rootRef} data-testid="floorplan" data-phase={phase} data-house={hi} data-answer={phase === "ask" ? house.final[obj] : undefined}>
      <GameHud round={hi + 1} rounds={houses.length} label="House" prompt={prompt} score={score} timer={walking ? { key: `w${hi}`, ms: walkMs(house), tone: "accent" } : null} />
      <div className={`${k.stage} ${s.stage}`}>
        {phase === "intro" ? (
          <div className={s.card} key={`i${hi}`}>
            <span className={s.eyebrow}>House {hi + 1}</span>
            <span className={s.big}>{drops} things to put away</span>
            <span className={s.sub}>{moves === 0 ? "Watch where each one is left" : moves === 1 ? "Then one of them gets moved" : `Then ${moves} of them get moved`}</span>
          </div>
        ) : (
          <div className={s.plan} key={`p${hi}`} style={{ aspectRatio: `${VW} / ${VH}` }}>
            <svg className={s.svg} viewBox={`${-PAD} ${-PAD} ${VW} ${VH}`} aria-hidden>
              <rect x={-PAD} y={-PAD} width={VW} height={VH} rx="10" className={s.walls} />
              {house.rooms.map((r, i) => (
                <rect key={i} x={r.x + 2} y={r.y + 2} width={r.w - 4} height={r.h - 4} rx="4" className={s.floor} data-lit={i === litRoom || undefined} />
              ))}
              {house.doors.map((d, i) => (
                <rect key={i} className={s.door} x={d.dir === "v" ? d.x - 3 : d.x - 11} y={d.dir === "v" ? d.y - 11 : d.y - 3} width={d.dir === "v" ? 6 : 22} height={d.dir === "v" ? 22 : 6} rx="1.5" />
              ))}
              {shown.map(({ obj: o, room, tone, label }) => {
                const r = house.rooms[room]!;
                const size = Math.min(40, r.w * 0.42, r.h * 0.42);
                return (
                  <g key={`${o}-${room}-${tone ?? "now"}`} className={s.obj} data-tone={tone} style={{ "--ox": `${r.cx}px`, "--oy": `${r.cy + 6}px` } as CSSProperties}>
                    <g transform={`translate(${-size / 2} ${-size / 2}) scale(${size / 100})`}>
                      <ObjectArt id={o} />
                    </g>
                    {label && (
                      <text y={size / 2 + 11} textAnchor="middle" className={s.objLabel}>
                        {label}
                      </text>
                    )}
                  </g>
                );
              })}
              {walking && (
                <g className={s.walker} style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transitionDuration: `${si === 0 ? 0 : house.moveMs}ms` }}>
                  <circle r="16" className={s.halo} />
                  <circle r="6" className={s.dot} />
                  {carrying && (
                    <g transform="translate(-13 -40) scale(0.26)" className={s.carried}>
                      <ObjectArt id={carrying} />
                    </g>
                  )}
                </g>
              )}
            </svg>
            {house.rooms.map((r, i) => (
              <button
                key={i}
                type="button"
                className={s.room}
                style={{ left: pct(r.x, VW), top: pct(r.y, VH), width: `${(r.w / VW) * 100}%`, height: `${(r.h / VH) * 100}%` }}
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
            <Bursts bursts={bursts} />
          </div>
        )}
      </div>

      <div className={s.panel}>
        {(phase === "ask" || phase === "feedback") && (
          <div className={s.find} key={`f${hi}-${ai}`}>
            <span className={s.findIcon}>
              <ObjectIcon id={obj} size={38} />
            </span>
            <span className={s.findText}>
              Where is the <b>{OBJECT_LABEL[obj]}</b>{moves > 0 ? " now" : ""}?
            </span>
            <span className={s.pips} aria-hidden>
              {house.asks.map((_, i) => (
                <span key={i} data-state={i < housePicks.length ? (housePicks[i]!.right ? "right" : "wrong") : i === ai ? "now" : undefined} />
              ))}
            </span>
          </div>
        )}
        {phase === "done" && (
          <div className={s.after}>
            <ComboMeter streak={streak} multiplier={comboMultiplier(streak)} />
            <button type="button" className={k.next} onClick={next} ref={focusNoScroll} data-testid="floorplan-next">
              {hi + 1 < houses.length ? "Next house" : "See results"} →
            </button>
          </div>
        )}
        {(phase === "walk" || phase === "intro") && <p className={s.hint}>{moves > 0 ? "Watch closely: some things get picked up again and moved." : "Remember which room each thing is left in."}</p>}
      </div>
    </div>
  );
}
