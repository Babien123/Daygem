import s from "./Liars.module.css";

/** What each of the seven has on their head, so they are easy to tell apart: drawn behind the face, and in front of it. */
const BACK: Record<number, string> = {
  0: "M24 1.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13Z",
  2: "M24 4c12 0 16.5 8 16.5 17.5 0 5.5.5 9-1 12.5-3 1.5-6 1-8 0H16.5c-2 1-5 1.5-8 0-1.5-3.5-1-7-1-12.5C7.5 12 12 4 24 4Z",
  4: "M12.5 3a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2Zm23 0a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2Z",
};
const FRONT: Record<number, string> = {
  0: "M9.5 21C9.5 11.5 16 7 24 7s14.5 4.5 14.5 14C34 19 31 15.5 29 12.5 25.5 17.5 16.5 20 9.5 21Z",
  1: "M9 20C8 10 14 5.5 23 6c4-3 11-2.5 14.5 2-1 1-2 1.5-3 1.8C38 12.5 39 16 38.8 20c-3-1-5-3-6-5.5C26 18 15.5 17 11.8 14.5 11 16.5 10 18.5 9 20Z",
  2: "M9.5 21.5C9.5 11 16 6.5 24 6.5S38.5 11 38.5 21.5c-1.5-2.5-3-5-4-7-6 1.5-15 1.5-21 0-1 2-2.5 4.5-4 7Z",
  3: "M9.5 19V10.5c3-4 8-5.5 14.5-5.5s11.5 1.5 14.5 5.5V19l-3-5.5c-7-1.5-16-1.5-23 0Z",
  4: "M9.5 20.5C9.5 11.5 16 7 24 7s14.5 4.5 14.5 13.5C32 19 27 16 24 11.5 21 16 16 19 9.5 20.5Z",
  5: "M9.5 19.5 8 10l5 2 .5-7 5.5 4.5L23.5 3l3.5 6 6-5 .5 7.5 5.5-1.5-1 9.5c-1.5-2-2.5-3.5-3.5-5-6 1.5-15 1.5-21.5 0-1 1.5-2 3-3.5 5Z",
  6: "M8.5 17.5C8.5 8.5 15 4.5 24 4.5s15.5 4 15.5 13c2 .5 2 3.5 0 4-10-2.5-21-2.5-31 0-2-.5-2-3.5 0-4Z",
};

/** One of the people: friendly by nature, smiling when you trust them, masked when you don't. */
export function Face({ who, mood }: { who: number; mood?: "honest" | "liar" }) {
  return (
    <svg viewBox="0 0 48 52" className={s.face} data-mood={mood} aria-hidden>
      <path d="M3 52v-3.5C3 40 11 36.5 24 36.5S45 40 45 48.5V52Z" className={s.body} />
      <path d="M8 46c2-4.5 8-6 14-6.2" className={s.shine} />
      {BACK[who] && <path d={BACK[who]} className={s.hair} />}
      <circle cx="24" cy="22" r="15" className={s.head} />
      <path d="M36.5 14a15 15 0 0 1-19 21.5A17 17 0 0 0 36.5 14Z" className={s.shadow} />
      {FRONT[who] && <path d={FRONT[who]} className={s.hair} />}
      <g className={s.eyes}>
        <ellipse cx="18" cy="23.5" rx="3.2" ry="3.9" fill="#fff" />
        <ellipse cx="30" cy="23.5" rx="3.2" ry="3.9" fill="#fff" />
        <circle cx="18.7" cy="24" r="1.9" className={s.pupil} />
        <circle cx="30.7" cy="24" r="1.9" className={s.pupil} />
      </g>
      {mood === "honest" ? <path d="M18.5 29.5q5.5 5.5 11 0" className={s.mouth} /> : mood === "liar" ? <path d="M19 31.5q5 1.5 10-2" className={s.mouth} /> : <path d="M20.5 31h7" className={s.mouth} />}
      {mood === "liar" && (
        <g className={s.mask}>
          <path d="M7.5 19.5Q24 13 40.5 19.5q-.5 9-7.5 10-5.5.5-9-4.5-3.5 5-9 4.5-7-1-7.5-10Zm7 3.8q3.5 3.2 7 .4-3.3-3-7-.4Zm12 .4q3.5 2.8 7-.4-3.7-2.6-7 .4Z" fillRule="evenodd" />
          <path d="M9.5 19.7Q24 14.4 38.5 19.7" className={s.maskShine} />
        </g>
      )}
    </svg>
  );
}
