import { memo } from "react";
import s from "./Odometer.module.css";

/** A little red car, seen from the side. The wheels are pictures of their own: one that turns inside another is drawn again every frame. */
function Car() {
  return (
    <span className={s.car}>
      <svg viewBox="0 0 96 48" focusable="false">
        <ellipse cx="48" cy="44" rx="42" ry="4" fill="#4d1a06" opacity=".5" />
        <path d="M4 31C4 24 9 21 17 20L27 9C29 7 31 6 34 6H56C60 6 62 7 65 10L75 20C86 21 92 24 92 31V35C92 38 90 39 87 39H9C6 39 4 37 4 34Z" fill="#a3123d" />
        <path d="M4 29C4 23 9 20 17 19L27 8C29 6 31 5 34 5H56C60 5 62 6 65 9L75 19C86 20 92 23 92 29V31H4Z" fill="#ff4a74" />
        <path d="M24 19 31 11C32 10 33 9.5 35 9.5H43V19Z" fill="#c9f1ff" />
        <path d="M47 19V9.5H55C58 9.5 60 10 62 12L69 19Z" fill="#c9f1ff" />
        <path d="M10 22.5C30 21 66 21 87 23.5" stroke="#ffb3c6" strokeWidth="2" fill="none" strokeLinecap="round" />
        <circle cx="88" cy="28" r="3.2" fill="#ffe27a" />
        <rect x="3.5" y="26" width="4" height="5" rx="2" fill="#ffd05a" />
      </svg>
      {["a", "b"].map((at) => (
        <svg key={at} viewBox="-9 -9 18 18" className={s.wheel} data-at={at} focusable="false">
          <circle r="8.5" fill="#4a1230" />
          <circle r="4.6" fill="#ffe3b0" />
          <path d="M-4 0H4M0 -4V4" stroke="#4a1230" strokeWidth="1.6" />
        </svg>
      ))}
    </span>
  );
}

/** The road under the counter. The car is as far along it as the run is. */
export const Road = memo(function Road({ at, stopped }: { at: number; stopped: boolean }) {
  return (
    <div className={s.road} data-stopped={stopped || undefined} aria-hidden>
      <span className={s.lane}>
        <span />
      </span>
      <svg viewBox="0 0 30 40" className={s.flag} focusable="false">
        <path d="M5 2V39" stroke="#ffe3b0" strokeWidth="3" strokeLinecap="round" />
        <path d="M6 3H28V18H6Z" fill="#fff" />
        <path d="M6 3h5.5v5H6zM17 3h5.5v5H17zM11.5 8H17v5h-5.5zM22.5 8H28v5h-5.5zM6 13h5.5v5H6zM17 13h5.5v5H17z" fill="#d01d4e" />
      </svg>
      <span className={s.drive} style={{ transform: `translateX(${at * 100}%)` }}>
        <Car />
      </span>
    </div>
  );
});
