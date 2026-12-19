"use client";

import { Spark } from "@/games/kit/Juice";

import { type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { GameHud } from "@/games/kit/GameHud";
import { WORLD } from "@/games/pinpoint/logic";
import type { GameViewProps } from "@/platform/types";
import { bearing, borderDistanceKm, findCountry, heatColor, heatOf, heatWord, MAX_GUESSES, pickTarget, scoreFor, suggest, type WCountry } from "./logic";
import { sfx } from "@/platform/sfx";
import s from "./Warmer.module.css";

interface Guess {
  country: WCountry;
  km: number;
  heat: number;
  dir: number;
}

type Phase = "guessing" | "found" | "gaveup";

export function WarmerGame({ seed, onFinish }: GameViewProps) {
  const target = useMemo(() => pickTarget(seed), [seed]);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [phase, setPhase] = useState<Phase>("guessing");
  const [text, setText] = useState("");
  const [active, setActive] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const start = useRef(performance.now());
  const inputRef = useRef<HTMLInputElement>(null);
  const finished = useRef(false);

  const guessed = useMemo(() => new Set(guesses.map((g) => g.country.name)), [guesses]);
  const options = useMemo(() => suggest(text, guessed), [text, guessed]);
  const best = guesses.reduce<Guess | null>((b, g) => (!b || g.km < b.km ? g : b), null);
  const last = guesses[guesses.length - 1];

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

  const worth = scoreFor(guesses.length + 1, true);
  const fills = new Map(guesses.map((g) => [g.country.name, g.country === target ? "var(--accent)" : heatColor(g.heat)]));
  if (phase === "gaveup") fills.set(target.name, "var(--accent)");
  const sorted = [...guesses].sort((a, b) => a.km - b.km);

  return (
    <div className={s.game}>
      <GameHud
        round={guesses.length}
        label="Guesses"
        prompt={phase === "found" ? `Found it: ${target.label}` : phase === "gaveup" ? `It was ${target.label}` : "Find the hidden country"}
        score={phase === "found" ? scoreFor(guesses.length, true) : 0}
        timer={null}
      />

      <div className={s.mapWrap}>
        {phase === "found" && <Spark tone="great" sparks={20} spread={140} />}
        <svg viewBox={`0 0 ${WORLD.width} ${WORLD.height}`} className={s.map} role="img" aria-label="World map with your guesses">
          <g className={s.land}>
            {WORLD.countries.map((c, i) => (
              <path
                key={i}
                d={c.d}
                style={fills.has(c.name) ? ({ "--fill": fills.get(c.name) } as CSSProperties) : undefined}
                data-guessed={fills.has(c.name) || undefined}
                data-target={(phase !== "guessing" && c.name === target.name) || undefined}
                data-last={(last && c.name === last.country.name) || undefined}
              />
            ))}
          </g>
        </svg>
        {last && phase === "guessing" && (
          <div className={s.toast} key={guesses.length} style={{ "--heat": heatColor(last.heat) } as CSSProperties}>
            <span className={s.toastName}>{last.country.label}</span>
            <span className={`${s.toastKm} num`}>{last.km === 0 ? "0 km" : `${last.km.toLocaleString("en-US")} km`}</span>
            <span className={s.toastWord}>
              {heatWord(last.km)}
              {guesses.length > 1 && last !== best && last.km > (best?.km ?? 0) ? " · colder than your best" : guesses.length > 1 && last === best ? " · your closest yet" : ""}
            </span>
            {last.km > 0 && (
              <span className={s.arrow} style={{ transform: `rotate(${last.dir}deg)` }} aria-label={`Head ${compass(last.dir)}`}>
                ↑
              </span>
            )}
          </div>
        )}
      </div>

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
                    <button type="button" className={s.option} data-active={i === active} onPointerDown={(e) => e.preventDefault()} onClick={() => submit(o)}>
                      {o.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button type="button" className={s.go} onClick={() => submit(findCountry(text) ?? options[active] ?? null)} disabled={!text.trim()}>
            Guess
          </button>
        </div>
      ) : (
        <div className={s.done} data-found={phase === "found"}>
          <span className={s.doneTitle}>{phase === "found" ? `${target.label} in ${guesses.length} ${guesses.length === 1 ? "guess" : "guesses"}` : `The answer was ${target.label}`}</span>
          <span className={s.doneSub}>{phase === "found" ? `+${scoreFor(guesses.length, true)} points` : "No points this time"}</span>
          <button type="button" className={s.go} onClick={finish} autoFocus>
            See results →
          </button>
        </div>
      )}

      <div className={s.meta}>
        {error ? <span className={s.error}>{error}</span> : phase === "guessing" ? <span className={s.hint}>{guesses.length ? `Find it now for ${worth} points` : "Start anywhere. Each guess tells you how far you are, and which way."}</span> : <span />}
        {phase === "guessing" && guesses.length >= 3 && (
          <button type="button" className={s.giveUp} onClick={() => setPhase("gaveup")}>
            Give up
          </button>
        )}
      </div>

      {sorted.length > 0 && (
        <ol className={s.list} aria-label="Your guesses, closest first">
          {sorted.map((g) => (
            <li key={g.country.name} className={s.row} data-target={g.country === target || undefined}>
              <span className={s.chip} style={{ background: g.country === target ? "var(--accent)" : heatColor(g.heat) }} />
              <span className={s.rowName}>{g.country.label}</span>
              <span className={s.bar}>
                <span style={{ width: `${Math.max(4, g.heat * 100)}%`, background: g.country === target ? "var(--accent)" : heatColor(g.heat) }} />
              </span>
              <span className={`${s.rowKm} num`}>{g.country === target ? "Found" : g.km === 0 ? "Bordering" : `${g.km.toLocaleString("en-US")} km`}</span>
              <span className={s.rowDir} style={{ transform: `rotate(${g.dir}deg)`, opacity: g.km === 0 && g.country !== target ? 0.35 : g.country === target ? 0 : 1 }} aria-hidden>
                ↑
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function compass(deg: number): string {
  return ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"][Math.round(deg / 45) % 8]!;
}
