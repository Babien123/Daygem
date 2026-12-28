"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
import k from "@/games/kit/Stage.module.css";
import { WordsKeyboard } from "@/games/kit/words-Keyboard";
import { sfx } from "@/platform/sfx";
import type { GameViewProps } from "@/platform/types";
import { COMBO_MS, compactRounds, createChain, hasWayOn, judge, type Link, PASSES, sampleFor, scoreLink, streakAt, TIME_MS, type Verdict } from "./logic";
import s from "./Chain.module.css";

const SAY: Record<Exclude<Verdict, "ok">, string> = {
  length: "Four or five letters",
  start: "Start with the pair",
  word: "Not in our word list",
  dupe: "Already in the chain",
};
type Flash = { n: number; kind: "good" | "bad" | "fresh"; text: string };
/** Words above the one being typed that are still drawn; older ones have left the board. */
const TRAIL = 4;
/** Where the shared pair stands on the board's eight columns. */
const PAIR_AT = 3;

export function ChainGame({ seed, onFinish }: GameViewProps) {
  const chain = useMemo(() => createChain(seed), [seed]);
  const [words, setWords] = useState<string[]>([chain.start]);
  /** The word the unbroken chain starts at. A fresh pair starts a new one. */
  const [cut, setCut] = useState(0);
  const [pair, setPair] = useState(chain.start.slice(-2));
  const [typed, setTyped] = useState("");
  const [links, setLinks] = useState<Link[]>([]);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [passes, setPasses] = useState(PASSES);
  const [over, setOver] = useState(false);
  const linksRef = useRef<Link[]>([]);
  const freshAt = useRef(0);
  const brokeAt = useRef(0);
  const gameStart = useRef(0);
  const finished = useRef(false);
  const [bursts, burst] = useBursts();
  const used = useMemo(() => new Set(words), [words]);

  useEffect(() => {
    gameStart.current = performance.now();
    const id = window.setTimeout(() => setOver(true), TIME_MS);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (over) {
      sfx.timeUp();
      setTyped("");
    }
  }, [over]);

  const nextFresh = useCallback(() => {
    const p = chain.fresh[freshAt.current % chain.fresh.length]!;
    freshAt.current++;
    return p;
  }, [chain]);

  const typeLetter = useCallback(
    (ch: string) => {
      if (over) return;
      setTyped((t) => (t.length >= 3 ? t : t + ch));
      sfx.tap();
    },
    [over],
  );
  const erase = useCallback(() => {
    if (over) return;
    setTyped((t) => t.slice(0, -1));
    sfx.back();
  }, [over]);

  const submit = useCallback(() => {
    if (over || !typed) return;
    const word = pair + typed;
    const v = judge(word, pair, used);
    if (v !== "ok") {
      setFlash({ n: performance.now(), kind: "bad", text: SAY[v] });
      sfx.wrong();
      if (v !== "length") setTyped("");
      return;
    }
    const now = performance.now() - gameStart.current;
    const l = scoreLink(word, pair, now, streakAt(linksRef.current, now, brokeAt.current));
    linksRef.current = [...linksRef.current, l];
    setLinks(linksRef.current);
    const nextUsed = new Set(used).add(word);
    setWords((w) => [...w, word]);
    setTyped("");
    burst({ x: 50, y: 44, tone: l.tough ? "great" : "good", sparks: l.tough ? 18 : 12, spread: l.tough ? 110 : 84 });
    if (hasWayOn(word, nextUsed)) {
      setPair(word.slice(-2));
      setFlash({ n: performance.now(), kind: "good", text: l.tough ? "Tough link!" : word.length === 5 ? "Lovely" : "Linked" });
    } else {
      const p = nextFresh();
      setPair(p);
      setCut(words.length + 1);
      setFlash({ n: performance.now(), kind: "fresh", text: `Nothing starts with ${word.slice(-2)}. Fresh start: ${p}` });
      window.setTimeout(() => sfx.whoosh(), 240);
    }
  }, [over, typed, pair, used, words.length, burst, nextFresh]);

  const pass = useCallback(() => {
    if (over || passes <= 0) return;
    setPasses((n) => n - 1);
    brokeAt.current = performance.now() - gameStart.current;
    const p = nextFresh();
    setPair(p);
    setCut(words.length);
    setTyped("");
    setFlash({ n: performance.now(), kind: "fresh", text: `New pair: ${p}` });
    sfx.whoosh();
  }, [over, passes, words.length, nextFresh]);

  const done = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    const all = linksRef.current;
    onFinish({ score: sumPoints(all), rounds: all.length ? compactRounds(all) : [{ points: 0, quality: 0 }], durationMs: Math.round(performance.now() - gameStart.current) });
  }, [onFinish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (over) {
        if (e.key === "Enter") done();
        return;
      }
      if (e.key === "Enter") return void (e.preventDefault(), submit());
      if (e.key === "Backspace") return void (e.preventDefault(), erase());
      if (e.key === "Escape") return void setTyped("");
      if (/^[a-zA-Z]$/.test(e.key)) typeLetter(e.key.toUpperCase());
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [over, submit, erase, typeLetter, done]);

  // The combo meter empties once the combo window after the last link has passed.
  const [comboLive, setComboLive] = useState(false);
  useEffect(() => {
    if (!links.length) return;
    setComboLive(true);
    const id = window.setTimeout(() => setComboLive(false), Math.max(0, links[links.length - 1]!.at + COMBO_MS - (performance.now() - gameStart.current)));
    return () => window.clearTimeout(id);
  }, [links]);
  const last = links[links.length - 1];
  const streak = last && comboLive && last.at >= brokeAt.current ? streakAt(links, last.at, brokeAt.current) : 0;
  let prompt: ReactNode = <>Start your word with <b className={s.pair}>{pair}</b></>;
  if (over) prompt = "Time!";
  else if (flash?.kind === "good" && last) prompt = <PointsLine points={last.points} parts={[`${last.base} word`, ...(last.tough ? [`${last.tough} tough pair`] : [])]} multiplier={last.multiplier} />;

  const sample = over ? null : sampleFor(pair, used);

  // Every word hangs from the one before it by the two letters they share. The word being typed stands still and
  // the finished ones move up out of its way, so each row's place is counted back from it.
  const rows: { i: number; letters: string; x: number; y: number }[] = [{ i: words.length, letters: pair + typed, x: PAIR_AT, y: 0 }];
  for (let i = words.length - 1; i >= Math.max(0, words.length - TRAIL); i--) {
    const w = words[i]!;
    rows.unshift({ i, letters: w, x: rows[0]!.x - w.length + 2, y: i - words.length });
  }
  const place = (r: { x: number; y: number }) => ({ ["--x" as string]: r.x, ["--y" as string]: r.y });

  return (
    <div className={s.game} data-testid="chain" data-phase={over ? "over" : "play"} data-pair={pair} data-sample={sample ?? ""}>
      <GameHud round={links.length} label="Links" prompt={prompt} score={sumPoints(links)} timer={over ? null : { key: "chain", ms: TIME_MS, tone: "accent" }} />

      <div className={k.duo} data-even>
        <div className={`${k.stage} ${s.board}`}>
          <svg className={s.ghosts} viewBox="0 0 300 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <rect key={n} x={-26 + n * 58} y={262 - n * 58} width="76" height="36" rx="18" transform={`rotate(-45 ${12 + n * 58} ${280 - n * 58})`} />
            ))}
          </svg>
          {over ? (
            <div className={s.whole} data-many={words.length > 18 || undefined}>
              {words.slice(-44).map((w, i) => (
                <span key={i} className={s.chip} style={{ animationDelay: `${Math.min(i * 34, 900)}ms` }}>
                  <b>{w.slice(0, 2)}</b>
                  {w.slice(2, -2)}
                  <b>{w.slice(-2)}</b>
                </span>
              ))}
            </div>
          ) : (
            <div className={s.chain}>
              <span className={s.said} role="img" aria-label={`Chain so far: ${words.join(", ")}`} />
              {rows.map((r) => (
                <span key={r.i} className={s.ring} style={place(r)} data-on={r.i > cut || undefined} aria-hidden />
              ))}
              {rows.map((r) => {
                const entry = r.i === words.length;
                const len = entry ? 5 : r.letters.length;
                // The pair that links up is gold, and so is the pair that the next word links to.
                const gold = (n: number) => n < 2 ? entry || r.i > 0 : !entry && n >= len - 2;
                return (
                  <div key={r.i} className={s.row} style={place(r)} data-gone={r.i < cut || undefined} aria-hidden={!entry || undefined}>
                    <div key={entry && flash?.kind === "bad" ? flash.n : 0} className={s.tiles} data-shake={(entry && flash?.kind === "bad") || undefined}>
                      {Array.from({ length: len }, (_, n) => {
                        const ch = r.letters[n];
                        return ch ? (
                          <span key={`${n}${ch}`} className={`${k.tile} ${s.tile}`} data-tone={gold(n) ? "hero" : undefined}>
                            {ch}
                          </span>
                        ) : (
                          <span key={n} className={`${k.slot} ${s.slot}`} data-next={n === r.letters.length || undefined} data-extra={n === 4 || undefined} />
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {flash && !over && (
            <span className={s.say} key={flash.n} data-kind={flash.kind}>
              {flash.text}
            </span>
          )}
          <Bursts bursts={bursts} />
        </div>

        {over ? (
          <div className={s.over}>
            <p className={s.overLine}>
              <b className="num">{links.length}</b> link{links.length === 1 ? "" : "s"} in 90 seconds
            </p>
            <button type="button" className={k.next} onClick={done} ref={focusNoScroll}>
              See results <span aria-hidden>→</span>
            </button>
          </div>
        ) : (
          <div className={s.controls}>
            <ComboMeter streak={streak} multiplier={last?.multiplier ?? 1} />
            <WordsKeyboard onLetter={typeLetter} onEnter={submit} onBack={erase} ready={typed.length > 1} />
            <button type="button" className={`${k.quiet} ${s.pass}`} onClick={pass} disabled={passes <= 0} data-testid="chain-pass">
              New pair <span className={s.left}>{passes} left</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
