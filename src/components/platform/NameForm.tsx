"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { getMe } from "@/platform/account";
import { usePlayer } from "@/platform/hooks";
import { NAME_NOT_ALLOWED, playerStore, setName } from "@/platform/player";
import { syncName } from "@/platform/server-sync";
import s from "./LeaderboardPreview.module.css";

/**
 * Puts a name on the boards. Everyone starts as a guest called "Player 4F2A"; a name turns that into
 * a guest profile, and an account (when sign-in is switched on) keeps it on other devices.
 */
export function NameForm({ shownAs, onSaved }: { /** The guest name others see now, when known. */ shownAs?: string; /** The server has the new name. */ onSaved?: () => void }) {
  const player = usePlayer();
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [canKeep, setCanKeep] = useState(false);
  useEffect(() => {
    if (!saved) return;
    void getMe().then((m) => setCanKeep(!!m && !m.saved && (m.providers.email || m.providers.google)));
  }, [saved]);
  if (saved)
    return (
      <p className={s.nameSaved} role="status" data-testid="name-saved">
        You&apos;re on the leaderboards as <strong>{player.name}</strong>. {canKeep ? <Link href="/profile">Save your profile to an account</Link> : <Link href="/profile">Change it on your profile</Link>}
      </p>
    );
  if (player.name) return null;
  return (
    <form
      className={s.nameForm}
      onSubmit={(e) => {
        e.preventDefault();
        if (!draft.trim()) return;
        if (!setName(draft)) return setErr(NAME_NOT_ALLOWED);
        setErr(null);
        setSaved(true);
        void syncName(playerStore.get().name).then(onSaved);
      }}
    >
      <label htmlFor="board-name">{shownAs ? <>Others see you as <strong>{shownAs}</strong>. Put your name on the board:</> : <>Others see you as a random &ldquo;Player&rdquo; name. Pick your own:</>}</label>
      <div className={s.nameRow}>
        <input id="board-name" className={s.input} value={draft} maxLength={18} autoComplete="nickname" placeholder="Your name" onChange={(e) => setDraft(e.target.value)} data-testid="board-name" />
        <Button type="submit" variant="secondary" size="sm">
          Save
        </Button>
      </div>
      {err && <span className={s.err} role="alert">{err}</span>}
    </form>
  );
}
