"use client";

import { type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ATLAS_BY_NAME, toMap, WORLD } from "@/games/kit/atlas";
import { GameHud, focusNoScroll } from "@/games/kit/GameHud";
import { Spark } from "@/games/kit/Juice";
import { type Box, growTo, Lifted, MapBoard, MapPin } from "@/games/kit/MapBoard";
import m from "@/games/kit/MapBoard.module.css";
import k from "@/games/kit/Stage.module.css";
import type { GameViewProps } from "@/platform/types";
import { sfx } from "@/platform/sfx";
import { bearing, borderDistanceKm, findCountry, HEAT_WORDS, heatColors, heatOf, heatWord, MAX_GUESSES, pickTarget, scoreFor, suggest, type WCountry } from "./logic";
import s from "./Warmer.module.css";

interface Guess {
  country: WCountry;
  km: number;
  heat: number;
  dir: number;
}

type Phase = "guessing" | "found" | "gaveup";

const heatStyle = (heat: number): CSSProperties => {
  const { a, b } = heatColors(heat);
  return { "--heat-a": a, "--heat-b": b, "--heat": heat } as CSSProperties;
};
const SHAPES = new Map(WORLD.countries.map((c) => [c.name, c.d]));
/** About how many kilometres one unit of the map is. */
const KM_A_UNIT = 37;

export function WarmerGame({ seed, onFinish }: GameViewProps) {
  const target = useMemo(() => pickTarget(seed), [seed]);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [phase, setPhase] = useState<Phase>("guessing");
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [whole, setWhole] = useState(false);
  const start = useRef(performance.now());
  const inputRef = useRef<HTMLInputElement>(null);
  const finished = useRef(false);

  const guessed = useMemo(() => new Set(guesses.map((g) => g.country.name)), [guesses]);
  const options = useMemo(() => suggest(text, guessed), [text, guessed]);
  const best = guesses.reduce<Guess | null>((b, g) => (!b || g.km < b.km ? g : b), null);
  const last = guesses[guesses.length - 1];
  const over = phase !== "guessing";

  useEffect(() => setActive(0), [text]);

  const submit = useCallback(
    (country: WCountry | null) => {
      if (phase !== "guessing") return;
      if (!country) {
        setError(text.trim() ? "Not a country we know. Pick one from the list." : null);
        return;
      }
      if (guessed.has(country.name)) {
        setError(`You already tried ${country.label}.`);
        sfx.back();
        return;
      }
      const km = country === target ? 0 : borderDistanceKm(country, target);
      const g: Guess = { country, km, heat: country === target ? 1 : heatOf(km), dir: bearing(country.c, target.c) };
      const next = [...guesses, g];
      setGuesses(next);
      setText("");
      setError(null);
      setWhole(false);
      if (country === target) {
        sfx.solved();
        setPhase("found");
      } else if (next.length >= MAX_GUESSES) {
        sfx.wrong();
        setPhase("gaveup");
      } else sfx.select(Math.round(g.heat * 4));
      inputRef.current?.focus();
    },
    [phase, text, guessed, target, guesses],
  );

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    const found = phase === "found";
    const score = scoreFor(guesses.length, found);
    onFinish({
      score,
      // One cell per guess for the share grid: how hot each guess was.
      rounds: guesses.map((g, i) => ({ quality: g.heat, points: found && i === guesses.length - 1 ? score : 0 })),
      durationMs: Math.round(performance.now() - start.current),
    });
  };

  const onKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, Math.max(0, options.length - 1)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      submit(findCountry(text) && !guessed.has(findCountry(text)!.name) ? findCountry(text) : (options[active] ?? null));
    }
  };

  const fills = useMemo(() => Object.fromEntries(guesses.filter((g) => g.country !== target).map((g) => [g.country.name, heatColors(g.heat).a])), [guesses, target]);
  const states = useMemo(() => (last ? { [last.country.name]: "last" } : undefined), [last]);
  const sorted = [...guesses].sort((a, b) => a.km - b.km || Number(b.country === target) - Number(a.country === target));
  const [tx, ty] = toMap(target.c);

  return (
    <div className={m.game}>
      <GameHud
        round={guesses.length}
        label="Guesses"
        prompt={phase === "found" ? <>Found it: <b className={s.what}>{target.label}</b></> : phase === "gaveup" ? <>It was <b className={s.what}>{target.label}</b></> : "Find the hidden country"}
        score={phase === "found" ? scoreFor(guesses.length, true) : 0}
      />

      <div className={s.play}>
        <MapBoard
          sea="indigo"
          land="violet"
          className={s.board}
          ms={900}
          fills={fills}
          states={states}
          view={(aspect) => (over ? around(target, 60, aspect) : whole || !best ? growTo([0, 0, WORLD.width, WORLD.height], aspect) : around(best.country, best.km / KM_A_UNIT + 26, aspect))}
          svgProps={{ role: "img", "aria-label": "World map with your guesses" }}
          over={
            <>
              {phase === "found" && <Spark tone="great" sparks={20} spread={140} />}
              {phase === "guessing" && best && best.km < 9000 && (
                <div className={m.tools}>
                  <button type="button" className={m.tool} onClick={() => setWhole((w) => !w)}>
                    {whole ? "Closest" : "World"}
                  </button>
                </div>
              )}
              {last && phase === "guessing" && (
                <div className={s.toast} key={guesses.length} style={heatStyle(last.heat)}>
                  <span className={s.arrow}>
                    {last.km > 0 && (
                      <span style={{ rotate: `${last.dir}deg` }} role="img" aria-label={`Head ${compass(last.dir)}`}>
                        <Arrow />
                      </span>
                    )}
                  </span>
                  <span className={s.toastText}>
                    <b>{last.country.label}</b>
                    <small>
                      {heatWord(last.km)}
                      {guesses.length > 1 ? (last === best ? " · your closest yet" : last.km > best!.km ? " · colder than your best" : "") : ""}
                    </small>
                  </span>
                  <span className={s.toastKm}>{last.km.toLocaleString("en-US")} km</span>
                </div>
              )}
            </>
          }
        >
          {(u, box) => (
            <>
              {last && phase === "guessing" && last.km > 0 && <Way key={guesses.length} guess={last} u={u} />}
              {over && (
                <>
                  <Lifted d={SHAPES.get(target.name) ?? ""} u={u} hue="gold" lift={6} />
                  <MapPin x={tx} y={ty} u={u} tone={phase === "found" ? "good" : "bad"} size={1.2} ring delay={300} label={target.label} box={box} />
                </>
              )}
            </>
          )}
        </MapBoard>

        <div className={s.side}>
          {phase === "guessing" ? (
            <div className={s.inputRow}>
              <div className={s.inputBox}>
                <input
                  ref={inputRef}
                  className={s.input}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={onKey}
                  placeholder={guesses.length ? "Next guess…" : "Type any country…"}
                  aria-label="Country"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus
                />
                {options.length > 0 && (
                  <ul className={s.options} role="listbox">
                    {options.map((o, i) => (
                      <li key={o.name} role="option" aria-selected={i === active}>
                        <button type="button" className={s.pick} data-active={i === active} onPointerDown={(e) => e.preventDefault()} onClick={() => submit(o)}>
                          {o.label}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <button type="button" className={`${k.next} ${s.go}`} onClick={() => submit(findCountry(text) ?? options[active] ?? null)} disabled={!text.trim()}>
                Guess
              </button>
            </div>
          ) : (
            <div className={s.done}>
              <p>
                <b>{phase === "found" ? `${target.label} in ${guesses.length} ${guesses.length === 1 ? "guess" : "guesses"}` : `The answer was ${target.label}`}</b>
                <span>{phase === "found" ? `+${scoreFor(guesses.length, true)} points` : "No points this time"}</span>
              </p>
              <button type="button" className={k.next} onClick={finish} ref={focusNoScroll}>
                See results <span aria-hidden>→</span>
              </button>
            </div>
          )}

          {phase === "guessing" && (
            <div className={s.meta}>
              {error ? (
                <span className={s.error}>{error}</span>
              ) : guesses.length ? (
                <span className={k.chip}>
                  Find it now for <b>{scoreFor(guesses.length + 1, true)}</b>
                </span>
              ) : (
                <span className={k.hint}>Start anywhere. Each guess tells you how far you are, and which way.</span>
              )}
              {guesses.length >= 3 && (
                <button type="button" className={`${k.quiet} ${s.giveUp}`} onClick={() => setPhase("gaveup")}>
                  Give up
                </button>
              )}
            </div>
          )}

          {sorted.length > 0 ? (
            <ol className={s.list} aria-label="Your guesses, closest first">
              {sorted.map((g) => (
                <li key={g.country.name} className={s.row} style={heatStyle(g.heat)} data-last={g === last || undefined} data-target={g.country === target || undefined}>
                  <span className={s.rowName}>{g.country.label}</span>
                  <span className={s.rowKm}>{g.country === target ? "Found" : g.km === 0 ? "Bordering" : `${g.km.toLocaleString("en-US")} km`}</span>
                  <span className={s.rowDir} style={{ rotate: `${g.dir}deg` }} aria-hidden>
                    {g.country !== target && <Arrow />}
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <ul className={s.scale} aria-label="How hot a guess can be">
              {HEAT_WORDS.map(([word, from], i) => (
                <li key={word} style={{ ...heatStyle(from > 1 ? heatOf(from * 1.3) : from ? heatOf(230) : 1), animationDelay: `${i * 60}ms` }}>
                  <b>{word}</b>
                  <span>{from > 1 ? `${from.toLocaleString("en-US")} km or more` : from ? "under 500 km" : "a neighbour"}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

function Arrow() {
  return (
    <svg viewBox="-12 -12 24 24" aria-hidden>
      <path d="M0-10L7.6-1.6H2.6V10H-2.6V-1.6H-7.6Z" fill="#fff" />
    </svg>
  );
}

/** On the map: from the last guess, that way. The same direction the plate below says. */
function Way({ guess: { country, dir, heat }, u }: { guess: Guess; u: number }) {
  const [x, y] = toMap(country.c);
  return (
    <g transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(${u.toFixed(4)}) rotate(${dir})`} style={heatStyle(heat)} className={s.way}>
      <g>
        <path d="M0-46L15-27H6V8A6 6 0 0 1-6 8V-27H-15Z" />
      </g>
    </g>
  );
}

/** The country with `r` map units round it: the camera closes in as the guesses get warmer. */
function around(c: WCountry, r: number, aspect: number): Box {
  const [cx, cy] = toMap(c.c);
  const [x0, y0, x1, y1] = ATLAS_BY_NAME.get(c.name)?.box ?? [cx, cy, cx, cy];
  const box = growTo([x0 - r, y0 - r, x1 - x0 + r * 2, y1 - y0 + r * 2.5], aspect);
  if (box[3] >= WORLD.height || box[2] >= WORLD.width) return growTo([0, 0, WORLD.width, WORLD.height], aspect);
  return [Math.min(Math.max(0, box[0]), WORLD.width - box[2]), Math.min(Math.max(-20, box[1]), WORLD.height - box[3]), box[2], box[3]];
}

function compass(deg: number): string {
  return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(deg / 45) % 8]!;
}
