"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FirstTimeTips, TipsLink, useFirstTime } from "@/games/kit/FirstTimeTips";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import type { GameViewProps } from "@/platform/types";
import { applyMove, canMove, cellXY, COLS, createMap, type FoeKind, FOES, hpOf, LIVES, MAX_LEVEL, type Move, pointAt, ROWS, scoreSiege, type Tower, type TowerKind, TOWERS, towerStat, WAVES, WaveSim } from "./logic";
import { SIEGE_TIPS } from "./tips";
import s from "./Siege.module.css";
import { sfx } from "@/platform/sfx";
import { TOWER_COLOR, TowerGlyph } from "./Glyph";

const KINDS: TowerKind[] = ["arrow", "cannon", "frost"];
const FOE_COLOR: Record<FoeKind, string> = { scout: "#f2a0b4", grunt: "#d0c4f5", brute: "#e5675f" };
type Phase = "plan" | "wave" | "over";

export function SiegeGame({ seed, onFinish }: GameViewProps) {
  const [tips, setTips] = useFirstTime("siege");
  const map = useMemo(() => createMap(seed), [seed]);
  const [towers, setTowers] = useState<Tower[]>([]);
  const [wave, setWave] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [killed, setKilled] = useState(0);
  const [phase, setPhase] = useState<Phase>("plan");
  const [sel, setSel] = useState<number | null>(null);
  const [pending, setPending] = useState<Move | null>(null);
  const [fast, setFast] = useState(false);
  const [lastWave, setLastWave] = useState<{ killed: number; leaked: number } | null>(null);
  const [, setFrame] = useState(0);
  const sim = useRef<WaveSim | null>(null);
  const start = useRef(0);
  const finished = useRef(false);
  const fastRef = useRef(fast);
  fastRef.current = fast;

  useEffect(() => {
    start.current = performance.now();
  }, []);

  const shown = pending ? applyMove(towers, pending) : towers;
  const road = useMemo(() => new Set(map.path), [map]);

  const tapCell = (c: number) => {
    if (phase !== "plan") return;
    if (road.has(c)) return;
    setSel(sel === c ? null : c);
    if (pending && pending.cell !== c) setPending(null);
  };

  const choose = (m: Move) => {
    if (!canMove(map, towers, m)) return;
    sfx.select(m.type === "upgrade" ? 4 : 1);
    setPending(m);
  };

  const send = () => {
    if (phase !== "plan" || !pending) return;
    const next = applyMove(towers, pending);
    setTowers(next);
    setPending(null);
    setSel(null);
    sim.current = new WaveSim(map, next, wave);
    sfx.place();
    sfx.whoosh();
    setPhase("wave");
  };

  // Run the wave.
  useEffect(() => {
    if (phase !== "wave") return;
    let raf = 0;
    // Step by elapsed time, not by frame, so a wave runs at the same speed on 60 Hz, 120 Hz and slow devices.
    // 3 sim steps per 60 Hz frame (normal) and 9 (fast), as before; catch-up is capped so a stalled tab doesn't jump.
    let last = performance.now();
    let carry = 0;
    const loop = (now: number) => {
      const w = sim.current!;
      const perMs = (fastRef.current ? 9 : 3) / (1000 / 60);
      carry = Math.min(carry + Math.max(0, now - last) * perMs, 40);
      last = now;
      const steps = Math.floor(carry);
      carry -= steps;
      const deadBefore = w.foes.filter((f) => f.dead).length;
      const leakBefore = w.foes.filter((f) => f.leaked).length;
      for (let i = 0; i < steps && !w.done; i++) w.step();
      const deadNow = w.foes.filter((f) => f.dead).length;
      if (deadNow > deadBefore) sfx.pop();
      if (w.foes.filter((f) => f.leaked).length > leakBefore) sfx.thud();
      setFrame((f) => f + 1);
      if (w.done) {
        const r = w.result();
        const left = lives - r.leaked;
        setLives(left);
        setKilled((k) => k + r.killed);
        setLastWave(r);
        if (left <= 0) sfx.wrong();
        else if (wave + 1 >= WAVES) sfx.solved();
        else if (r.leaked === 0) sfx.levelUp();
        else sfx.near();
        if (left <= 0 || wave + 1 >= WAVES) setPhase("over");
        else {
          setWave(wave + 1);
          setPhase("plan");
        }
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const result = scoreSiege(killed, Math.max(0, lives));
  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    const total = map.waves.slice(0, wave + 1).reduce((t, w) => t + w.length, 0);
    onFinish({ score: result.points, rounds: [{ quality: total ? killed / total : 0, points: result.points }], durationMs: Math.round(performance.now() - start.current) });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter") phase === "plan" ? send() : phase === "over" && finish();
      if (e.key === " " && phase === "wave") {
        e.preventDefault();
        setFast((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const selTower = sel !== null ? shown.find((t) => t.cell === sel) : undefined;
  const realTower = sel !== null ? towers.find((t) => t.cell === sel) : undefined;
  const w = sim.current;
  const foes = phase === "wave" && w ? w.foes.filter((f) => !f.dead && !f.leaked && f.d >= 0) : [];
  const nextWave = map.waves[Math.min(wave, WAVES - 1)]!;
  const counts = (["scout", "grunt", "brute"] as FoeKind[]).map((k) => [k, nextWave.filter((x) => x === k).length] as const).filter(([, n]) => n);

  const pathD = map.path.map((c, i) => {
    const [x, y] = cellXY(c);
    return `${i ? "L" : "M"}${x + 0.5} ${y + 0.5}`;
  });
  const [ex, ey] = cellXY(map.path[0]!);
  const [ox, oy] = cellXY(map.path[map.path.length - 1]!);

  const prompt =
    phase === "over" ? (
      <span className={lives > 0 ? s.good : s.bad}>{lives <= 0 ? "The walls fell" : result.clean ? "Not one got through!" : "You held the valley"}</span>
    ) : phase === "wave" ? (
      `Wave ${wave + 1} is coming`
    ) : lastWave && lastWave.leaked ? (
      <span className={s.bad}>{lastWave.leaked} got through. Build or upgrade</span>
    ) : wave === 0 ? (
      "Tap a square to build"
    ) : (
      "Build or upgrade"
    );

  return (
    <div className={s.game}>
      {tips && <FirstTimeTips tips={SIEGE_TIPS} onClose={() => setTips(false)} />}
      <GameHud round={Math.min(wave + 1, WAVES)} rounds={WAVES} label="Wave" prompt={prompt} score={result.points} timer={null} />

      <div className={s.status}>
        <span className={s.lives} role="img" aria-label={`${Math.max(0, lives)} lives`} data-testid="siege-lives" data-lives={Math.max(0, lives)}>
          {Array.from({ length: LIVES }, (_, i) => (
            <span key={i} data-lost={i >= lives || undefined} />
          ))}
        </span>
        <span className={s.next}>
          {phase !== "over" && (
            <>
              <span className={s.nextLabel}>{phase === "wave" ? "Now" : "Next"}:</span>
              {counts.map(([k, n]) => (
                <span key={k} className={s.foeCount} title={FOES[k].name}>
                  <span className={s.foeDot} data-kind={k} style={{ background: FOE_COLOR[k] }} />
                  {n}× {FOES[k].name}
                </span>
              ))}
            </>
          )}
        </span>
      </div>

      <svg className={s.board} viewBox={`0 0 ${COLS} ${ROWS}`} data-testid="siege-board" data-phase={phase}>
        <defs>
          <pattern id="siegeGrass" width="1" height="1" patternUnits="userSpaceOnUse">
            <rect width="1" height="1" fill="#15181c" />
            <rect x="0.03" y="0.03" width="0.94" height="0.94" rx="0.12" fill="#1a1e24" />
          </pattern>
        </defs>
        <rect width={COLS} height={ROWS} fill="url(#siegeGrass)" />
        <path d={pathD.join(" ")} className={s.roadEdge} />
        <path d={pathD.join(" ")} className={s.road} />
        <path d={pathD.join(" ")} className={s.roadDash} />
        <text x={ex + 0.5} y={ey + 0.62} className={s.gateText}>
          ▸
        </text>
        <g transform={`translate(${ox + 0.5} ${oy + 0.5})`}>
          <rect x="-0.36" y="-0.4" width="0.72" height="0.8" rx="0.08" className={s.keep} />
          <path d="M-0.36 -0.4 v-0.14 h0.18 v0.1 h0.1 v-0.1 h0.16 v0.1 h0.1 v-0.1 h0.18 v0.14" className={s.keep} />
        </g>

        {Array.from({ length: COLS * ROWS }, (_, c) => {
          if (road.has(c)) return null;
          const [x, y] = cellXY(c);
          return (
            <rect
              key={c}
              x={x + 0.04}
              y={y + 0.04}
              width={0.92}
              height={0.92}
              rx={0.14}
              className={s.cell}
              data-cell={c}
              data-sel={sel === c || undefined}
              role="button"
              aria-label={`Square ${x + 1}, ${y + 1}`}
              onClick={() => tapCell(c)}
            />
          );
        })}

        {selTower && (
          <circle cx={cellXY(selTower.cell)[0] + 0.5} cy={cellXY(selTower.cell)[1] + 0.5} r={towerStat(selTower).range} className={s.range} style={{ stroke: TOWER_COLOR[selTower.kind] }} />
        )}

        {shown.map((t) => {
          const [x, y] = cellXY(t.cell);
          const ghost = pending && pending.cell === t.cell;
          return (
            <g key={`${t.cell}-${t.level}`} transform={`translate(${x + 0.5} ${y + 0.5})`} className={s.tower} data-ghost={ghost || undefined} data-tower={t.kind} data-at={t.cell} pointerEvents="none">
              <TowerGlyph kind={t.kind} />
              {Array.from({ length: t.level }, (_, i) => (
                <circle key={i} cx={-0.2 + i * 0.2} cy={0.38} r={0.06} fill={TOWER_COLOR[t.kind]} />
              ))}
            </g>
          );
        })}

        {w?.shots.map((sh, i) => {
          const [x, y] = cellXY(sh.from);
          return sh.kind === "frost" ? (
            <circle key={i} cx={x + 0.5} cy={y + 0.5} r={towerStat(towers.find((t) => t.cell === sh.from) ?? { cell: 0, kind: "frost", level: 1 }).range * ((w.tick - sh.tick + 1) / 4)} className={s.pulse} />
          ) : (
            <line key={i} x1={x + 0.5} y1={y + 0.5} x2={sh.to[0]} y2={sh.to[1]} className={s.shot} style={{ stroke: TOWER_COLOR[sh.kind], strokeWidth: sh.kind === "cannon" ? 0.1 : 0.05 }} />
          );
        })}

        {foes.map((f) => {
          const [x, y] = pointAt(map.path, f.d);
          const r = f.kind === "brute" ? 0.27 : f.kind === "scout" ? 0.15 : 0.2;
          return (
            <g key={f.id} transform={`translate(${x} ${y})`}>
              <circle r={r} fill={FOE_COLOR[f.kind]} stroke="#0c0c10" strokeWidth="0.04" />
              <rect x={-0.25} y={-r - 0.14} width={0.5} height={0.06} rx={0.03} fill="#0c0c10" opacity="0.7" />
              <rect x={-0.25} y={-r - 0.14} width={0.5 * Math.max(0, f.hp / f.maxHp)} height={0.06} rx={0.03} fill="#4fbf8b" />
            </g>
          );
        })}
      </svg>

      <div className={s.panel}>
        {phase === "plan" && sel === null && <span className={s.hint}>{pending ? "" : "Tap an empty square beside the road. Towers reach in a circle."}</span>}
        {phase === "plan" && sel !== null && !realTower && (
          <div className={s.choices}>
            {KINDS.map((k) => {
              const on = pending?.type === "build" && pending.kind === k;
              return (
                <button key={k} type="button" className={s.choice} data-on={on || undefined} style={{ ["--c" as string]: TOWER_COLOR[k] }} onClick={() => choose({ type: "build", cell: sel, kind: k })}>
                  <svg viewBox="-0.5 -0.5 1 1" width="30" height="30" aria-hidden>
                    <TowerGlyph kind={k} />
                  </svg>
                  <span className={s.choiceName}>{TOWERS[k].name}</span>
                  <span className={s.choiceText}>{TOWERS[k].text}</span>
                </button>
              );
            })}
          </div>
        )}
        {phase === "plan" && realTower && (
          <div className={s.upgrade}>
            <span>
              <b style={{ color: TOWER_COLOR[realTower.kind] }}>{TOWERS[realTower.kind].name}</b> level {realTower.level}
              {realTower.level < MAX_LEVEL ? `. Upgrade for more damage and reach.` : ". Fully upgraded."}
            </span>
            {realTower.level < MAX_LEVEL && (
              <button type="button" className={s.choice} data-on={pending?.type === "upgrade" || undefined} style={{ ["--c" as string]: TOWER_COLOR[realTower.kind] }} onClick={() => choose({ type: "upgrade", cell: realTower.cell })}>
                <span className={s.choiceName}>Upgrade to level {realTower.level + 1}</span>
              </button>
            )}
          </div>
        )}
        {phase === "wave" && (
          <span className={s.hint}>
            Foes this wave: {nextWave.length}. Toughness grows each wave ({hpOf("grunt", wave)} hp per grunt).
          </span>
        )}
        {phase === "over" && (
          <span className={s.hint}>
            {killed} stopped × 10 + {Math.max(0, lives)} lives × 60{result.clean ? " + 300 clean defence" : ""}
          </span>
        )}
      </div>

      <div className={s.footer}>
        {phase === "plan" && (
          <button type="button" className={s.go} onClick={send} disabled={!pending}>
            Send wave {wave + 1} →
          </button>
        )}
        {phase === "wave" && (
          <button type="button" className={s.ghost} onClick={() => setFast(!fast)} aria-pressed={fast}>
            {fast ? "▶ Normal speed" : "▶▶ Fast forward"}
          </button>
        )}
        {phase === "over" && (
          <button type="button" className={s.go} onClick={finish} ref={focusNoScroll}>
            See results →
          </button>
        )}
      </div>
      <div className={s.tipsRow}>
        <TipsLink onOpen={() => setTips(true)} />
      </div>
    </div>
  );
}

