import type { ReactNode } from "react";
import { type HueId, paint } from "@/components/play/palette";
import { FLAG_COUNTRIES } from "@/games/flags/data";
import { WavingFlag } from "@/games/flags/WavingFlag";
import type { Country } from "./logic";
import s from "./MoreOrLess.module.css";

const FLAG = new Map(FLAG_COUNTRIES.map((c) => [c.name, c.c]));
/** A country keeps its colour when it moves over and becomes the one to beat. */
const HUE: HueId[] = ["blue", "orchid", "teal", "violet", "pink", "indigo"];
const COAT = ["#fff", "#ffd34e", "#ff9ac6", "#8fe9ff", "#ffb066"];

/** Two people on Iceland's, nine on China's. */
const heads = (pop: number) => Math.max(2, Math.min(9, Math.round(1.9 * Math.log10(pop / 2e5) + 2)));

/**
 * A country on its platform: a flag, its people, and the name and number on the front.
 * The platform rides up and down (`level`, a share of the board's height); the text stays where it is.
 */
export function Platform({ country, index, at, state, level, children }: { country: Country; index: number; at: "gone" | "left" | "right" | "next"; state: "known" | "ask" | "right" | "wrong"; level: number; children: ReactNode }) {
  const n = heads(country.pop);
  return (
    <div className={s.platform} data-at={at} data-state={state} style={{ ...paint(HUE[index % HUE.length]!), ["--level" as string]: level }}>
      <div className={s.lift}>
        <div className={s.bob}>
          <span className={s.pole} aria-hidden />
          <div className={s.flag}>
            <WavingFlag code={FLAG.get(country.name)!} label={`Flag of ${country.name}`} gust={state === "right"} />
          </div>
          {state !== "ask" && (
            <svg className={s.people} viewBox="0 0 200 40" aria-hidden>
              {Array.from({ length: n }, (_, i) => (
                <g key={i} transform={`translate(${100 + (i - (n - 1) / 2) * 20.5} ${14 + (i % 2) * 4})`}>
                  <g className={s.person} fill={COAT[(i * 2 + index) % COAT.length]} style={{ ["--i" as string]: i }}>
                    <circle r="7.5" />
                    <path d="M-12.5 34V22a12.5 12.5 0 0 1 25 0v12Z" />
                  </g>
                </g>
              ))}
            </svg>
          )}
          <div className={s.body}>
            <svg width="100%" height="100%" aria-hidden>
              <pattern id="moreorless-crowd" width="36" height="52" patternUnits="userSpaceOnUse">
                <g fill="rgb(var(--c-t))">
                  <circle cx="9" cy="10" r="4.5" />
                  <path d="M1.5 26a7.5 8.5 0 0 1 15 0Z" />
                  <circle cx="27" cy="36" r="4.5" />
                  <path d="M19.5 52a7.5 8.5 0 0 1 15 0Z" />
                </g>
              </pattern>
              <rect width="100%" height="100%" fill="url(#moreorless-crowd)" opacity="0.3" />
            </svg>
          </div>
        </div>
      </div>
      <div className={s.text} style={{ ["--len" as string]: Math.max(8, ...country.name.split(" ").map((w) => w.length), Math.ceil(country.name.length / 2)) }}>
        <b className={s.name}>{country.name}</b>
        {children}
      </div>
    </div>
  );
}
