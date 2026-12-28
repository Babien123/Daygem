import s from "./Imposter.module.css";

/**
 * The four in the line-up. They look exactly alike while you guess, so nothing gives the imposter away; only the
 * answer changes them: the imposter turns red and pulls down its mask, the other three smile.
 */
export type Mood = "idle" | "imposter" | "happy" | "sad" | "wait";

const BODY = "M50 6C76 6 88 26 88 50v34c0 10-11 12-15 5-4 7-13 7-17 0-3 6-9 6-12 0-4 7-13 7-17 0-4 7-15 5-15-5V50C12 26 24 6 50 6Z";

export function Fellow({ mood, turn }: { mood: Mood; turn: number }) {
  const bad = mood === "imposter";
  return (
    <svg className={s.fellow} viewBox="0 0 100 100" data-mood={mood} aria-hidden>
      <ellipse cx="50" cy="95" rx="34" ry="5" fill="var(--c-lo)" opacity="0.55" />
      <g className={s.body} style={{ animationDelay: `${turn * -0.7}s` }}>
        <path d={BODY} fill={bad ? "#ff4468" : "#fff"} />
        <path d="M50 6C76 6 88 26 88 50v34c0 10-11 12-15 5-4 7-13 7-17 0C74 74 78 34 50 6Z" fill={bad ? "#c4183a" : "rgb(var(--c-t))"} />
        {bad ? (
          <>
            <path d="M22 18L12-2l22 10ZM78 18L88-2 66 8Z" fill="#ffc84e" />
            <path d="M10 34c18-6 62-6 80 0l8-5-6 12 6 8-10-2c-6 14-26 16-38 6-12 10-32 8-38-6L2 49l6-8-6-12Z" fill="#4a1590" />
            <path d="M24 38l20 6c-2 9-17 9-20-6ZM76 38l-20 6c2 9 17 9 20-6Z" fill="#ffe27a" />
            <circle cx="36" cy="43.500" r="2.800" fill="#4a1590" />
            <circle cx="64" cy="43.500" r="2.800" fill="#4a1590" />
            <path d="M32 62c10 7 26 7 36 0-2 14-10 19-18 19s-16-5-18-19Z" fill="#7a0a2c" />
            <path d="M38 65.500l4 7 4-5.500ZM62 65.500l-4 7-4-5.500Z" fill="#fff" />
          </>
        ) : (
          <>
            {mood === "happy" ? (
              <path d="M25 46q9-13 18 0M57 46q9-13 18 0" fill="none" stroke="var(--c-lo)" strokeWidth="6" strokeLinecap="round" />
            ) : (
              <>
                <ellipse cx="34" cy="42" rx="11" ry="13" fill="#fff" stroke="var(--c-b)" strokeWidth="3" />
                <ellipse cx="66" cy="42" rx="11" ry="13" fill="#fff" stroke="var(--c-b)" strokeWidth="3" />
                <g className={s.pupils} style={{ animationDelay: `${turn * -1.3}s` }}>
                  <circle cx="34" cy="43" r="6.500" fill="var(--c-lo)" />
                  <circle cx="66" cy="43" r="6.500" fill="var(--c-lo)" />
                  <circle cx="36.500" cy="40" r="2.200" fill="#fff" />
                  <circle cx="68.500" cy="40" r="2.200" fill="#fff" />
                </g>
              </>
            )}
            <circle cx="21" cy="59" r="5.500" fill="#ff8fb0" opacity="0.85" />
            <circle cx="79" cy="59" r="5.500" fill="#ff8fb0" opacity="0.85" />
            <path d={mood === "happy" ? "M38 58c3 13 21 13 24 0Z" : mood === "sad" ? "M41 67q9-9 18 0" : "M43 62q7 4 14 0"} fill={mood === "happy" ? "var(--c-lo)" : "none"} stroke="var(--c-lo)" strokeWidth={mood === "happy" ? 3 : 4.500} strokeLinecap="round" strokeLinejoin="round" />
          </>
        )}
      </g>
    </svg>
  );
}
