import { memo } from "react";
import s from "./Stepping.module.css";

/** Light on the water, and a few lily pads where there is room beside the stones. */
export const Pond = memo(function Pond() {
  return (
    <span className={s.pond} aria-hidden>
      <svg viewBox="0 0 400 400" preserveAspectRatio="none" className={s.glints}>
        <path d="M18 42h46M122 24h30M236 50h58M330 30h34M60 118h26M348 126h38M10 208h30M300 214h22M180 160h20M92 262h38M356 296h32M22 330h50M206 312h28M270 372h52M120 382h34" />
      </svg>
      {["a", "b", "c", "d"].map((at) => (
        <svg key={at} viewBox="0 0 120 92" className={s.pad} data-at={at}>
          <path d="M60 14C93 14 114 28 114 47S93 82 60 82 6 66 6 47C6 38 11 30 20 24L62 47 47 15Z" className={s.padSide} />
          <path d="M60 6C93 6 114 20 114 39S93 74 60 74 6 58 6 39C6 30 11 22 20 16L62 39 47 7Z" className={s.padTop} />
          <path d="M62 39 100 28M62 39 104 48M62 39 78 67M62 39 44 68M62 39 18 50" className={s.padVein} />
          {at === "b" || at === "c" ? (
            <g transform="translate(76 30)">
              <path d="M0 14C-16 12-22 2-20-6-12-6-4-2 0 6 4-2 12-6 20-6 22 2 16 12 0 14Z" className={s.petalB} />
              <path d="M0 14C-10 6-12-8 0-19 12-8 10 6 0 14Z" className={s.petalA} />
              <circle cy="5" r="4" className={s.petalC} />
            </g>
          ) : null}
        </svg>
      ))}
    </span>
  );
});

/** The flag on the stone to reach. */
export function Flag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={className} aria-hidden>
      <path d="M9 45V5" className={s.pole} />
      <path d="M10 6C18 1 24 11 36 6V25C24 30 18 20 10 25Z" className={s.cloth} />
      <path d="M10 6C18 1 24 11 36 6V12C24 17 18 7 10 12Z" className={s.fold} />
    </svg>
  );
}
