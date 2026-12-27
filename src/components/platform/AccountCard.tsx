"use client";

import { usePane } from "@/components/swipe/pager-store";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { confirmOver13, deleteEverything, getMe, type Me, pullHistory, sendEmailLink, signInWithGoogle, signOut } from "@/platform/account";
import s from "./AccountCard.module.css";

type Age = "ask" | "over" | "under";

/**
 * Save your progress (stage 3). Playing never needs this: guests play, rank and keep a name.
 * Age is asked only here, before saving with email or Google; under 13 simply stays a guest.
 */
export function AccountCard() {
  const [me, setMe] = useState<Me | null | "loading">("loading");
  const [age, setAge] = useState<Age>("ask");
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reload, setReload] = useState(0);

  const inPane = usePane() !== null;
  useEffect(() => {
    let live = true;
    void (async () => {
      const m = await getMe();
      if (!live) return;
      setMe(m);
      if (m?.ageOk) setAge("over");
      const q = new URLSearchParams(inPane ? "" : window.location.search);
      if (q.has("saved") && m?.saved) {
        const added = await pullHistory();
        if (live) setBanner(added > 0 ? `Saved. ${added} earlier ${added === 1 ? "result was" : "results were"} copied to this device.` : "Saved. Your progress now follows you to any device you sign in on.");
      } else if (q.has("saveError")) {
        setError("Signing in didn't work. The link may have expired: try again.");
      }
    })();
    return () => {
      live = false;
    };
  }, [reload, inPane]);

  if (me === "loading") return <div className={`skeleton ${s.sk}`} />;
  if (!me) return null;

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const gdpr = (
    <div className={s.data}>
      <a href="/api/me/export" className={s.link} download data-testid="export-data">
        Download my data
      </a>
      <button
        type="button"
        className={s.danger}
        disabled={busy}
        data-testid="delete-account"
        onBlur={() => setConfirmDelete(false)}
        onClick={() => {
          if (!confirmDelete) return setConfirmDelete(true);
          void run(async () => {
            if (await deleteEverything()) {
              setConfirmDelete(false);
              setBanner("Deleted. Everything about you is gone from the server and this device.");
              setReload((n) => n + 1);
            } else setError("Couldn't delete right now. Try again in a minute.");
          });
        }}
      >
        {confirmDelete ? "Tap again: delete everything for good" : me.saved ? "Delete my account" : "Delete my data"}
      </button>
      <Link href="/privacy" className={s.link}>
        Privacy
      </Link>
    </div>
  );

  if (me.saved) {
    return (
      <section className={s.card} data-testid="account-saved">
        {banner && <p className={s.banner}>{banner}</p>}
        <div className={s.row}>
          <div>
            <h2 className={s.title}>Progress saved</h2>
            <p className={s.text}>
              Signed in as <b>{me.email}</b>. Sign in with the same account on another device to play there with the same scores.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() =>
              void run(async () => {
                await signOut();
                setBanner(null);
                setReload((n) => n + 1);
              })
            }
          >
            Sign out
          </Button>
        </div>
        {error && <p className={s.error}>{error}</p>}
        {gdpr}
      </section>
    );
  }

  const any = me.providers.email || me.providers.google;
  return (
    <section className={s.card} data-testid="account-guest">
      {banner && <p className={s.banner}>{banner}</p>}
      <h2 className={s.title}>Save your progress</h2>
      <p className={s.text}>
        You&apos;re playing as a guest, and that&apos;s fine: your scores count on the leaderboards. Save them to an email or Google account to keep them if you clear
        your browser or play on another device.
      </p>

      {!any ? (
        <p className={s.muted}>Saving with email or Google is coming soon.</p>
      ) : age === "ask" ? (
        <div className={s.ask} data-testid="age-ask">
          <span>Are you 13 or older?</span>
          <Button
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => void run(async () => setAge((await confirmOver13()) ? "over" : "ask"))}
            data-testid="age-yes"
          >
            Yes
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setAge("under")} data-testid="age-no">
            No
          </Button>
        </div>
      ) : age === "under" ? (
        <p className={s.muted} data-testid="age-under">
          No problem. Keep playing as a guest: everything works the same, and your scores still count. Ask a parent if you want to save them later.
        </p>
      ) : sent ? (
        <p className={s.banner} data-testid="link-sent">
          Check your inbox for an email to <b>{sent}</b> and open the link <b>on this device</b> to keep this device&apos;s scores. It works for 15 minutes.
        </p>
      ) : (
        <div className={s.options}>
          {me.providers.google && (
            <Button variant="secondary" disabled={busy} onClick={() => void run(async () => setError(await signInWithGoogle()))} data-testid="google">
              <GoogleMark /> Continue with Google
            </Button>
          )}
          {me.providers.email && (
            <form
              className={s.emailRow}
              onSubmit={(e) => {
                e.preventDefault();
                const to = email.trim();
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return setError("That doesn't look like an email address.");
                void run(async () => {
                  const err = await sendEmailLink(to);
                  if (err) setError(err);
                  else setSent(to);
                });
              }}
            >
              <input className={s.input} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" aria-label="Email" autoComplete="email" data-testid="email" />
              <Button type="submit" variant="accent" disabled={busy}>
                Email me a link
              </Button>
            </form>
          )}
        </div>
      )}
      {error && <p className={s.error}>{error}</p>}
      {gdpr}
    </section>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
