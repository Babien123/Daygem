"use client";

import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { focusNoScroll, GameHud } from "@/games/kit/GameHud";
import { Bursts, ComboMeter, useBursts } from "@/games/kit/Juice";
import { PointsLine } from "@/games/kit/PointsLine";
import { sumPoints } from "@/games/kit/scoring";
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

export function ChainGame({ seed, onFinish }: GameViewProps) {
  const chain = useMemo(() => createChain(seed), [seed]);
  const [words, setWords] = useState<string[]>([chain.start]);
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
    burst({ x: 50, y: 40, tone: l.tough ? "great" : "good", sparks: l.tough ? 16 : 10, spread: 70 });
    if (hasWayOn(word, nextUsed)) {
      setPair(word.slice(-2));
      setFlash({ n: performance.now(), kind: "good", text: l.tough ? "Tough link!" : word.length === 5 ? "Lovely" : "Linked" });
    } else {
      const p = nextFresh();
      setPair(p);
      setFlash({ n: performance.now(), kind: "fresh", text: `Nothing starts with ${word.slice(-2)}. Fresh start: ${p}` });
      window.setTimeout(() => sfx.whoosh(), 240);
    }
  }, [over, typed, pair, used, burst, nextFresh]);

  const pass = useCallback(() => {
    if (over || passes <= 0) return;
    setPasses((n) => n - 1);
    brokeAt.current = performance.now() - gameStart.current;
    const p = nextFresh();
    setPair(p);
    setTyped("");
    setFlash({ n: performance.now(), kind: "fresh", text: `New pair: ${p}` });
    sfx.whoosh();
  }, [over, passes, nextFresh]);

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
  let prompt: ReactNode = <span className={s.ask}>Start your word with <b className={s.pairText}>{pair}</b></span>;
  if (over) prompt = <span className={s.ask}>Time!</span>;
  else if (flash?.kind === "good" && last) prompt = <PointsLine points={last.points} parts={[`${last.base} word`, ...(last.tough ? [`${last.tough} tough pair`] : [])]} multiplier={last.multiplier} />;

  const trail = words.slice(-4);
  const sample = over ? null : sampleFor(pair, used);

  return (
    <div className={s.game} data-testid="chain" data-phase={over ? "over" : "play"} data-pair={pair} data-sample={sample ?? ""}>
      <GameHud round={links.length} label="Links" prompt={prompt} score={sumPoints(links)} timer={over ? null : { key: "chain", ms: TIME_MS, tone: "accent" }} />

      <div className={s.trail} aria-label={`Chain so far: ${words.join(", ")}`} role="img">
        {words.length > trail.length && <span className={s.more}>+{words.length - trail.length}</span>}
        {trail.map((w, i) => (
          <span key={`${words.length - trail.length + i}-${w}`} className={s.link} data-new={(i === trail.length - 1 && words.length > 1) || undefined} data-start={(words.length - trail.length + i === 0) || undefined}>
            {words.length - trail.length + i > 0 ? (
              <>
                <span className={s.linkLead}>{w.slice(0, 2)}</span>
                <span className={s.linkHead}>{w.slice(2, -2)}</span>
              </>
            ) : (
              <span className={s.linkHead}>{w.slice(0, -2)}</span>
            )}
            <span className={s.linkTail}>{w.slice(-2)}</span>
          </span>
        ))}
      </div>

      <div className={s.entryWrap}>
        <div className={s.entry} data-kind={flash?.kind} key={flash?.kind === "bad" ? `entry-${flash.n}` : "entry"}>
          {[0, 1, 2, 3, 4].map((i) => {
            const ch = i < 2 ? pair[i] : typed[i - 2];
            return (
              <span key={i} className={s.slot} data-fixed={i < 2 || undefined} data-filled={(i >= 2 && !!ch) || undefined} data-optional={i === 4 || undefined}>
                {ch ?? ""}
              </span>
            );
          })}
        </div>
        <div className={s.say} key={`say-${flash?.n ?? 0}`} data-kind={flash?.kind}>
          {flash && !over ? flash.text : "\u00a0"}
        </div>
        <Bursts bursts={bursts} />
      </div>

      {over ? (
        <div className={s.over}>
          <p className={s.overLine}>
            <b>{links.length}</b> link{links.length === 1 ? "" : "s"} in 90 seconds.
          </p>
          <button type="button" className={s.primary} onClick={done} ref={focusNoScroll}>
            See results
          </button>
        </div>
      ) : (
        <>
          <ComboMeter streak={streak} multiplier={last?.multiplier ?? 1} />
          <WordsKeyboard onLetter={typeLetter} onEnter={submit} onBack={erase} />
          <div className={s.actions}>
            <button type="button" className={s.ghost} onClick={pass} disabled={passes <= 0} data-testid="chain-pass">
              New pair <span className={s.count}>{passes} left</span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
