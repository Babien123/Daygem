"use client";

import Link from "next/link";
import { type ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { TiltPoster } from "@/components/console/TiltPoster";
import { setCoversMove, useCoversChoice, useDeviceWantsStill } from "@/platform/motion";
import { canVibrate, getVolume, setVibration, setVolume, subscribeSound, vibrationOn, type Volume, VOLUMES } from "@/platform/sfx";
import s from "./SettingsView.module.css";

const LEVEL: Record<Volume, string> = { off: "Off", low: "Low", normal: "Normal", high: "High" };
/** The cover in the preview: colourful, and its foil shows the movement well. */
const PREVIEW = "echo";

/** Sound, vibration and moving covers. Every choice takes effect at once and is kept on this device. */
export function SettingsView() {
  const volume = useSyncExternalStore(subscribeSound, getVolume, () => "normal" as Volume);
  const vibration = useSyncExternalStore(subscribeSound, vibrationOn, () => true);
  const covers = useCoversChoice();
  const deviceStill = useDeviceWantsStill();
  // Known only in the browser. Until then the switch stands as if it could be used.
  const [device, setDevice] = useState<{ vibrates: boolean; touch: boolean } | null>(null);
  useEffect(() => setDevice({ vibrates: canVibrate(), touch: navigator.maxTouchPoints > 0 }), []);

  return (
    <div className={s.wrap} data-testid="settings">
      <header className={s.head}>
        <Link href="/profile" className={s.back}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M15 5l-7 7 7 7" />
          </svg>
          Profile
        </Link>
        <h1 className={s.title}>Settings</h1>
        <p className={s.note}>Changes apply at once and are saved on this device.</p>
      </header>

      <section className={s.panel} data-hue="violet" aria-labelledby="set-sound">
        <div className={s.what}>
          <h2 id="set-sound">Sound</h2>
          <p>Taps, right answers and wins. Sound &amp; Rhythm games still play their music when this is off, because you need to hear it to play.</p>
        </div>
        <div className={s.levels} role="radiogroup" aria-labelledby="set-sound">
          {VOLUMES.map((v) => (
            <label key={v} className={s.level} data-on={v === volume || undefined}>
              <input type="radio" name="volume" value={v} checked={v === volume} onChange={() => setVolume(v)} className="sr-only" />
              {LEVEL[v]}
            </label>
          ))}
        </div>
      </section>

      {/* A computer has nothing to vibrate with, so the choice isn't shown there. */}
      {(!device || device.touch) && (
        <section className={s.panel} data-hue="teal">
          <Switch
            id="set-vibration"
            title="Vibration"
            on={vibration && device?.vibrates !== false}
            disabled={device?.vibrates === false}
            onChange={setVibration}
          >
            {device?.vibrates === false ? "This browser can't make the phone vibrate. iPhones don't allow it for websites." : "A short buzz when you answer, win or open a game."}
          </Switch>
        </section>
      )}

      <section className={s.panel} data-hue="blue">
        <div className={s.covers}>
          <div className={s.preview}>
            <TiltPoster id={PREVIEW} />
          </div>
          <Switch id="set-covers" title="Moving covers" on={covers && !deviceStill} disabled={deviceStill} onChange={setCoversMove}>
            {deviceStill ? "Your device is set to reduce motion, so the covers already stand still." : "Covers that float, tilt and shine, and the light drifting behind them. Turn it off if the site feels slow or restless."}
          </Switch>
        </div>
      </section>

    </div>
  );
}

function Switch({ id, title, on, disabled, onChange, children }: { id: string; title: string; on: boolean; disabled?: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <div className={s.row}>
      <div className={s.what}>
        <h2 id={id}>{title}</h2>
        <p id={`${id}-text`}>{children}</p>
      </div>
      <button type="button" role="switch" aria-checked={on} aria-labelledby={id} aria-describedby={`${id}-text`} disabled={disabled} className={s.switch} onClick={() => onChange(!on)} data-testid={id}>
        <i aria-hidden />
      </button>
    </div>
  );
}
