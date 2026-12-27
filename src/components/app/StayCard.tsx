"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { isAndroid, isIos, promptInstall, thisDevice, useInstall } from "@/platform/install";
import { REMINDER_HOURS } from "@/platform/reminder-time";
import { setReminder, turnOffReminder, useReminder } from "@/platform/reminders";
import s from "./StayCard.module.css";

const HIDDEN_KEY = "daygem:stay-hidden";
const HIDE_DAYS = 30;

/** "8 – 9 AM" or "08–09": the free Vercel plan starts the job somewhere within the hour. */
const during = (hour: number) => new Intl.DateTimeFormat(undefined, { hour: "numeric" }).formatRange(new Date(2026, 0, 1, hour), new Date(2026, 0, 1, hour + 1));

/**
 * "Never miss a day": put Daygem on the home screen, and get a reminder when the day's games are out.
 * Shows only what this browser can do, and nothing when that is nothing.
 *
 * `nudge` is the version for a finished Daily Set: it can be closed (for a month) and goes away once
 * there is nothing left to set up. Without it (the profile) the card stays, as the place to change things.
 */
export function StayCard({ nudge = false }: { nudge?: boolean }) {
  const install = useInstall();
  const reminder = useReminder();
  const [hidden, setHidden] = useState(nudge);
  const [steps, setSteps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (nudge) setHidden(hiddenLately());
  }, [nudge]);

  if (!install || !reminder || hidden) return null;
  const { state, hour } = reminder;
  const canInstall = install === "prompt" || install === "ios" || install === "menu";
  const canRemind = state !== "unavailable";
  // Inside TikTok or Instagram neither works; say where they do.
  const inApp = install === "in-app";
  const todo = canInstall || state === "off" || state === "needs-install";
  if (nudge ? !todo || inApp : !canInstall && !canRemind && !inApp) return null;

  const run = async (job: () => Promise<string | null | void>) => {
    setBusy(true);
    setError(null);
    setError((await job().catch(() => "That didn't work. Try again.")) ?? null);
    setBusy(false);
  };
  const hide = () => {
    try {
      window.localStorage.setItem(HIDDEN_KEY, new Date().toISOString());
    } catch {
      /* closed for this visit only */
    }
    setHidden(true);
  };
  const device = thisDevice();
  const phone = isIos(device) || isAndroid(device);

  return (
    <section className={s.card} data-hue="pink" aria-labelledby="stay-title" data-testid="stay-card">
      <div className={s.head}>
        <h2 id="stay-title" className={s.title}>
          Never miss a day
        </h2>
        {nudge && (
          <button type="button" className={s.close} onClick={hide} aria-label="Hide this">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <path d="m4 4 8 8M12 4l-8 8" />
            </svg>
          </button>
        )}
      </div>

      {inApp && <p className={s.text}>Open Daygem in {isIos(device) ? "Safari" : "Chrome"} to put it on your home screen and get a daily reminder. This app&apos;s built-in browser can&apos;t do either.</p>}

      {canInstall && (
        <div className={s.row} data-testid="stay-install">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" width={44} height={44} className={s.icon} />
          <div className={s.what}>
            <b>{phone ? "Add to your home screen" : "Install Daygem"}</b>
            <span>{phone ? "Opens full screen, like an app. Nothing to download." : "Its own window and icon on this computer."}</span>
          </div>
          {install === "prompt" ? (
            <Button variant="accent" onClick={() => void promptInstall()}>
              {phone ? "Add" : "Install"}
            </Button>
          ) : (
            <Button variant="accent" onClick={() => setSteps((v) => !v)} aria-expanded={steps}>
              {steps ? "Close" : "Show me"}
            </Button>
          )}
          {steps && install !== "prompt" && (
            <ol className={s.steps}>
              {install === "ios" ? (
                <>
                  <li>
                    Tap <ShareGlyph /> <b>Share</b> in your browser. If you don&apos;t see it, look under <b>•••</b>.
                  </li>
                  <li>
                    Scroll down and tap <b>Add to Home Screen</b>.
                  </li>
                  <li>
                    Tap <b>Add</b>.
                  </li>
                </>
              ) : (
                <>
                  <li>
                    Open your browser&apos;s menu (<b>⋮</b> or <b>☰</b>).
                  </li>
                  <li>
                    Tap <b>Add to Home screen</b> or <b>Install app</b>.
                  </li>
                </>
              )}
            </ol>
          )}
        </div>
      )}

      {canRemind && (
        <div className={s.row} data-testid="stay-reminder" data-state={state}>
          <span className={s.bell} data-on={state === "on" || undefined}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M6 10a6 6 0 1 1 12 0c0 5 2 6.5 2 6.5H4S6 15 6 10ZM10 20a2.2 2.2 0 0 0 4 0" />
            </svg>
          </span>
          <div className={s.what}>
            <b>Daily reminder</b>
            <span>
              {state === "on" && "On for this device. Skipped on days you've already finished the set."}
              {state === "off" && "One notification a day when the new games are out."}
              {state === "needs-install" && "Works once Daygem is on your home screen. Open it from there to turn this on."}
              {state === "blocked" && "Notifications from Daygem are blocked. Allow them in your browser's site settings, then come back."}
            </span>
          </div>
          {state === "off" && (
            <Button variant={canInstall ? "secondary" : "accent"} disabled={busy} onClick={() => void run(() => setReminder(hour))}>
              {busy ? "Turning on…" : "Turn on"}
            </Button>
          )}
          {state === "on" && (
            <>
              <Button variant="ghost" onClick={() => void run(turnOffReminder)}>
                Turn off
              </Button>
              <div className={s.times} role="group" aria-label="When to remind you">
                {REMINDER_HOURS.map((t) => (
                  <button key={t.hour} type="button" aria-pressed={t.hour === hour} disabled={busy} onClick={() => void run(() => setReminder(t.hour))}>
                    <b>{t.label}</b>
                    <span className="num">{during(t.hour)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {error && (
        <p className={s.error} role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function hiddenLately(): boolean {
  try {
    const at = window.localStorage.getItem(HIDDEN_KEY);
    return !!at && Date.now() - new Date(at).getTime() < HIDE_DAYS * 86_400_000;
  } catch {
    return false;
  }
}

function ShareGlyph() {
  return (
    <svg className={s.share} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v12M8 6.5 12 3l4 3.5M7 10H5v11h14V10h-2" />
    </svg>
  );
}
