"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { getVolume, setVolume, subscribeSound, vibrationFollowsSound, type Volume, VOLUMES } from "@/platform/sfx";
import s from "./SoundToggle.module.css";

const LABEL: Record<Volume, string> = { off: "Off", low: "Low", normal: "Normal", high: "High" };

function SpeakerIcon({ level, size = 18 }: { level: Volume; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fillOpacity="0.15" />
      {level === "off" ? (
        <path d="M16 9.5l5 5M21 9.5l-5 5" />
      ) : (
        <>
          <path d="M15.2 10a2.8 2.8 0 0 1 0 4" />
          {level !== "low" && <path d="M17.6 7.8a6 6 0 0 1 0 8.4" />}
          {level === "high" && <path d="M20 5.6a9.2 9.2 0 0 1 0 12.8" />}
        </>
      )}
    </svg>
  );
}

/** Speaker button: opens a small menu to set the volume (Off, Low, Normal, High). Settings has the rest. `settings` adds the way there. */
export function SoundToggle({ className, testId = "sound-toggle", settings = false }: { className?: string; testId?: string; settings?: boolean }) {
  const level = useSyncExternalStore(subscribeSound, getVolume, () => "normal" as Volume);
  const follows = useSyncExternalStore(subscribeSound, vibrationFollowsSound, () => true);
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <span className={s.wrap} ref={wrap}>
      <button
        type="button"
        className={className}
        onClick={() => setOpen((o) => !o)}
        aria-pressed={level !== "off"}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Sound: ${LABEL[level]}. Change volume`}
        title={`Sound: ${LABEL[level]}`}
        data-testid={testId}
        data-level={level}
      >
        <SpeakerIcon level={level} />
      </button>
      {open && (
        <div className={s.menu} role="menu" aria-label="Volume" data-testid={`${testId}-menu`}>
          <div className={s.head}>Volume</div>
          {VOLUMES.map((v) => (
            <button
              key={v}
              type="button"
              role="menuitemradio"
              aria-checked={v === level}
              className={s.item}
              data-on={v === level || undefined}
              onClick={() => {
                setVolume(v);
                setOpen(false);
              }}
            >
              <SpeakerIcon level={v} size={16} />
              <span>{LABEL[v]}</span>
              <span className={s.bars} aria-hidden>
                {[1, 2, 3].map((k) => (
                  <i key={k} data-lit={VOLUMES.indexOf(v) >= k || undefined} />
                ))}
              </span>
            </button>
          ))}
          {follows && <p className={s.note}>Off also stops vibration.</p>}
          {settings && (
            <Link href="/settings" role="menuitem" className={s.all} onClick={() => setOpen(false)}>
              All settings
            </Link>
          )}
        </div>
      )}
    </span>
  );
}
