"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { useFocusTrap } from "@/components/ui/useFocusTrap";
import { challengeLink, challengePath, challengeText, type Challenge } from "@/platform/challenge";
import { usePlayer } from "@/platform/hooks";
import { NAME_NOT_ALLOWED, setName } from "@/platform/player";
import { fmt } from "@/platform/share";
import { sfx } from "@/platform/sfx";
import s from "./ChallengeSheet.module.css";

/** Who you're challenging: a friend from the curve (with their score on the same puzzle), or anyone. */
export interface ChallengeTarget {
  name: string;
  score: number;
}

/**
 * "Challenge Mira": a face-off (you vs them on this puzzle), the message that goes with the link,
 * and Send / Copy. When the friend is ahead you can also race their score right away.
 * Asks for your name first if you haven't set one, since the friend sees it.
 */
export function ChallengeSheet({ gameId, gameTitle, puzzle, score, timeline, to, onClose }: { gameId: string; gameTitle: string; puzzle: number; score: number; timeline?: [number, number][]; to: ChallengeTarget | null; onClose: () => void }) {
  const player = usePlayer();
  const [draft, setDraft] = useState(player.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const named = player.name.trim().length > 0;

  useFocusTrap(panel);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const mine: Challenge = { gameId, puzzle, name: player.name.trim() || "A friend", score, ...(timeline ? { timeline } : {}) };
  const link = challengeLink(mine);
  const text = challengeText({ gameTitle, puzzle, score, to: to?.name, theirs: to?.score, link });
  const ahead = to ? to.score > score : false;
  const gap = to ? Math.abs(to.score - score) : 0;
  // Race their score now: the same kind of link, built from their side (their pace isn't known, so it's a believable one).
  const raceTheirs = to && ahead ? challengePath({ gameId, puzzle, name: to.name, score: to.score }) : null;

  const flash = (msg: string) => {
    setStatus(msg);
    sfx.hit(2);
    window.setTimeout(() => setStatus((m) => (m === msg ? null : m)), 2400);
  };
  const saveName = () => {
    if (!draft.trim()) return setNameError("Add a name so your friend knows who it's from.");
    if (!setName(draft)) return setNameError(NAME_NOT_ALLOWED);
    setNameError(null);
  };
  const hasShare = typeof navigator !== "undefined" && typeof navigator.share === "function";
  const send = async () => {
    try {
      await navigator.share({ text });
    } catch {
      /* cancelled */
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      flash(link ? "Challenge copied. Paste it to your friend." : "Message copied");
    } catch {
      setStatus("Copying isn't allowed here. Select the text above instead.");
    }
  };

  const heading = to ? `Challenge ${to.name}` : "Challenge a friend";
  return createPortal(
    <div className={s.backdrop} onClick={onClose} data-testid="challenge-sheet">
      <div className={s.panel} role="dialog" aria-modal="true" aria-label={heading} tabIndex={-1} ref={panel} onClick={(e) => e.stopPropagation()}>
        <div className={s.head}>
          <h2 className={s.title}>{heading}</h2>
          <button type="button" className={s.close} onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <div className={s.faceoff} data-ahead={ahead || undefined}>
          <div className={s.side} data-you>
            <i aria-hidden>{(player.name.trim() || "Y").charAt(0).toUpperCase()}</i>
            <span>You</span>
            <b className="num">{fmt(score)}</b>
          </div>
          <span className={s.vs} aria-hidden>
            vs
          </span>
          <div className={s.side}>
            <i aria-hidden>{to ? to.name.trim().charAt(0).toUpperCase() || "?" : "?"}</i>
            <span>{to ? to.name : "Your friend"}</span>
            <b className="num">{to ? fmt(to.score) : "…"}</b>
          </div>
        </div>
        <p className={s.line} data-testid="challenge-line">
          {to
            ? gap === 0
              ? `Level on ${gameTitle}. A rematch settles it.`
              : ahead
                ? `${to.name} is ${fmt(gap)} ahead. Send a rematch, or race their score now.`
                : `You're ${fmt(gap)} ahead. Dare ${to.name} to take your run.`
            : `Your friend plays the same ${gameTitle} puzzle with your run racing alongside.`}
        </p>

        {!named && (
          <form
            className={s.name}
            onSubmit={(e) => {
              e.preventDefault();
              saveName();
            }}
          >
            <label htmlFor="challenge-name">Your name, so they know who it&apos;s from</label>
            <div>
              <input id="challenge-name" value={draft} maxLength={20} autoComplete="nickname" onChange={(e) => setDraft(e.target.value)} placeholder="e.g. Sam" data-testid="challenge-name" />
              <Button type="submit" variant="secondary">
                Save
              </Button>
            </div>
            {nameError && <span className={s.error}>{nameError}</span>}
          </form>
        )}

        <pre className={s.text} data-testid="challenge-text">
          {text}
        </pre>
        {!link && <p className={s.hint}>Links work on the live site. Here the message goes without one.</p>}

        <div className={s.actions}>
          {hasShare && (
            <Button variant="accent" onClick={send} disabled={!named} data-testid="challenge-send">
              Send challenge…
            </Button>
          )}
          <Button variant={hasShare ? "secondary" : "accent"} onClick={copy} disabled={!named} data-testid="challenge-copy">
            {link ? "Copy link" : "Copy message"}
          </Button>
          {raceTheirs && (
            <Button href={raceTheirs} variant="secondary">
              Race {to!.name}&apos;s {fmt(to!.score)}
            </Button>
          )}
        </div>
        <p className={s.status} role="status">
          {status ?? (to ? `${to.name} races your run on the same puzzle. Duels never change anyone's daily score.` : "If they haven't played it yet, it's their daily and counts. Otherwise it's a duel that never changes a score.")}
        </p>
      </div>
    </div>,
    document.body,
  );
}
